<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useConfigStore } from '@/stores/config';
import { subscribeThemeTransition } from '@/utils/themeTransition';

/**
 * ThemeTransition —— 主题切换的「昼夜」过渡
 * 全屏 canvas 绘制天空渐变 + 日月升落 + 星空渐显
 *
 * 性能要点（移动端）：
 * 1. 不给 <html> 加任何「全站禁用过渡」的类。这类 `#app *` 规则要重新匹配整棵子树，
 *    首页 800 个星点会让一次 class 变更就阻塞主线程 190ms 左右。
 * 2. 主题真正翻转放到动画**结束**、画布仍完全不透明时再做，
 *    重排/重绘全部藏在画布后面，1s 的动画过程本身零阻塞。
 * 3. 翻转后的下一帧才退场，且用 CSS 过渡交给合成器做淡出，
 *    这样即使重排把主线程占住，淡出依旧匀速。
 */
const DURATION_MS = 1000;
const EXIT_MS = 260;
const SPRITE_SIZE = 192;

const config = useConfigStore();
const canvasRef = ref<HTMLCanvasElement | null>(null);
const active = ref(false);

let running = false;
let targetDark = false;
let toDark = true;
let raf = 0;
let exitTimer = 0;
let stopped = false;
let removeResize: (() => void) | null = null;
let unsubscribe: (() => void) | null = null;

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** t: 0 左下 → 0.5 顶心 → 1 右下 */
function arcPos(t: number, w: number, h: number) {
  return { x: w * t, y: h * 0.18 + (t - 0.5) * (t - 0.5) * h * 2.4 };
}

const DAY_STOPS = [
  [110, 175, 230],
  [160, 210, 245],
  [210, 232, 250],
  [255, 232, 200],
];
const NIGHT_STOPS = [
  [8, 12, 28],
  [14, 20, 42],
  [24, 30, 58],
  [42, 28, 62],
];
const STOP_POS = [0, 0.35, 0.7, 1];

/**
 * 天空渐变预烘焙。
 *
 * 原来每帧都 createLinearGradient + 拼 4 个 rgb() 字符串，再全屏 fillRect，
 * 1 秒 60 帧就是 60 个渐变对象 + 240 次字符串拼接。桌面完全无感，但手机端
 * 这点分配压力会变成帧间隔抖动，和合成开销叠在一起就看得出卡。
 *
 * 改成一次性烘焙 SKY_STEPS 张 4×256 的竖向渐变图，每帧只做一次拉伸
 * drawImage：运行期零对象分配，且交给 GPU 采样而不是逐像素插值。
 */
const SKY_STEPS = 64;
const SKY_W = 4;
const SKY_H = 256;

let skyFrames: HTMLCanvasElement[] | null = null;

function buildSkyFrames(): HTMLCanvasElement[] {
  const frames: HTMLCanvasElement[] = [];
  for (let i = 0; i < SKY_STEPS; i++) {
    const t = i / (SKY_STEPS - 1);
    const c = document.createElement('canvas');
    c.width = SKY_W;
    c.height = SKY_H;
    const cx = c.getContext('2d')!;
    const g = cx.createLinearGradient(0, 0, 0, SKY_H);
    for (let k = 0; k < 4; k++) {
      const d = DAY_STOPS[k];
      const n = NIGHT_STOPS[k];
      const r = (d[0] + (n[0] - d[0]) * t) | 0;
      const gc = (d[1] + (n[1] - d[1]) * t) | 0;
      const b = (d[2] + (n[2] - d[2]) * t) | 0;
      g.addColorStop(STOP_POS[k], `rgb(${r},${gc},${b})`);
    }
    cx.fillStyle = g;
    cx.fillRect(0, 0, SKY_W, SKY_H);
    frames.push(c);
  }
  return frames;
}

/** 绘制昼夜天空，t: 0 白天 → 1 黑夜 */
function drawSky(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  if (!skyFrames) skyFrames = buildSkyFrames();
  const idx = Math.min(SKY_STEPS - 1, Math.max(0, Math.round(t * (SKY_STEPS - 1))));
  ctx.drawImage(skyFrames[idx], 0, 0, w, h);
}

/** 预绘太阳：仅球体，无光晕 */
function createSunSprite(size: number) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const bodyR = size * 0.32;

  const body = ctx.createRadialGradient(cx - bodyR * 0.25, cy - bodyR * 0.3, bodyR * 0.05, cx, cy, bodyR);
  body.addColorStop(0, '#fffef5');
  body.addColorStop(0.25, '#fff1a8');
  body.addColorStop(0.65, '#ffd25a');
  body.addColorStop(1, '#ffa824');
  ctx.beginPath();
  ctx.arc(cx, cy, bodyR, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx - bodyR * 0.28, cy - bodyR * 0.3, bodyR * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fill();

  return c;
}

/** 预绘月亮：球体 + 陨石坑，无光晕 */
function createMoonSprite(size: number) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const bodyR = size * 0.32;

  const body = ctx.createRadialGradient(cx - bodyR * 0.35, cy - bodyR * 0.35, bodyR * 0.12, cx, cy, bodyR);
  body.addColorStop(0, '#f8fafc');
  body.addColorStop(0.55, '#dbe4f0');
  body.addColorStop(1, '#9aabc0');
  ctx.beginPath();
  ctx.arc(cx, cy, bodyR, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, bodyR, 0, Math.PI * 2);
  ctx.clip();

  const shade = ctx.createRadialGradient(cx + bodyR * 0.55, cy, bodyR * 0.2, cx + bodyR * 0.2, cy, bodyR * 1.1);
  shade.addColorStop(0, 'rgba(80, 100, 130, 0.35)');
  shade.addColorStop(1, 'rgba(80, 100, 130, 0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, size, size);

  const craters: [number, number, number][] = [
    [-0.15, -0.2, 0.14],
    [0.2, -0.05, 0.1],
    [-0.05, 0.25, 0.12],
    [0.28, 0.22, 0.08],
    [-0.32, 0.08, 0.07],
  ];
  for (const [ox, oy, sr] of craters) {
    const x = cx + ox * bodyR;
    const y = cy + oy * bodyR;
    const cr = sr * bodyR;
    ctx.beginPath();
    ctx.arc(x, y, cr, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(120, 140, 165, 0.35)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - cr * 0.25, y - cr * 0.25, cr * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fill();
  }
  ctx.restore();

  return c;
}

/**
 * 日月精灵图只和尺寸有关，缓存起来。
 * 原来每次点切换都要重绘两张 192px 的离屏画布，第一次点击会卡一下。
 */
let spriteCache: { sun: HTMLCanvasElement; moon: HTMLCanvasElement } | null = null;

function getSprites() {
  if (!spriteCache) {
    spriteCache = { sun: createSunSprite(SPRITE_SIZE), moon: createMoonSprite(SPRITE_SIZE) };
  }
  return spriteCache;
}

function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  x: number,
  y: number,
  size: number,
  alpha: number
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
  ctx.restore();
}

async function begin(nextDark: boolean) {
  running = true;
  stopped = false;
  targetDark = nextDark;
  toDark = nextDark;

  // 冻结首页最贵的合成动画（800 个 3D 星点），
  // 把这一秒的 GPU 预算全让给画布。规则见 global.scss，只命中一个选择器。
  document.documentElement.classList.add('is-theme-transitioning');

  active.value = true;
  await nextTick();

  const canvas = canvasRef.value;
  // alpha:false 关掉逐像素混合通道，全屏填充更快。
  // 这里刻意不再加 desynchronized：安卓 Chrome 会把它路由到 low-latency
  // 路径，逐帧强制同步上传纹理，部分机型上反而和合成器抢锁、掉帧更明显。
  const ctx = canvas?.getContext('2d', { alpha: false });
  if (!canvas || !ctx) {
    // 拿不到画布上下文也要保证主题切换生效
    config.setDark(targetDark);
    finish();
    return;
  }

  const starX: number[] = [];
  const starY: number[] = [];
  const starS: number[] = [];
  for (let i = 0; i < 12; i++) {
    starX.push(Math.random());
    starY.push(Math.random() * 0.5);
    starS.push(Math.random() > 0.7 ? 2.5 : 1.5);
  }

  const spriteSize = SPRITE_SIZE;
  const { sun: sunSprite, moon: moonSprite } = getSprites();

  /** 当前进度（用于 resize 后立刻重绘，避免画布瞬间空一帧） */
  let paintedE = toDark ? 0 : 1;

  const paint = (w: number, h: number, e: number) => {
    paintedE = e;
    const size = Math.min(w * 0.18, 120);

    drawSky(ctx, w, h, toDark ? e : 1 - e);

    // 星空渐显
    const starA = toDark ? e : 1 - e;
    if (starA > 0.02) {
      ctx.globalAlpha = starA;
      ctx.fillStyle = '#fff';
      for (let i = 0; i < starX.length; i++) {
        ctx.fillRect(starX[i] * w, starY[i] * h, starS[i], starS[i]);
      }
      ctx.globalAlpha = 1;
    }

    const setPos = arcPos(lerp(0.5, 1, e), w, h);
    const risePos = arcPos(lerp(0, 0.5, e), w, h);
    const setA = 1 - e * 0.92;
    const riseA = Math.min(1, e * 1.25);

    if (toDark) {
      drawSprite(ctx, sunSprite, setPos.x, setPos.y, size, setA);
      drawSprite(ctx, moonSprite, risePos.x, risePos.y, size * 0.9, riseA);
    } else {
      drawSprite(ctx, moonSprite, setPos.x, setPos.y, size * 0.9, setA);
      drawSprite(ctx, sunSprite, risePos.x, risePos.y, size, riseA);
    }
  };

  const resize = (repaint = false) => {
    const w = Math.round(window.innerWidth);
    const h = Math.round(window.innerHeight);
    if (w === canvas.width && h === canvas.height) return;
    canvas.width = w;
    canvas.height = h;
    if (repaint) paint(w, h, paintedE);
  };
  resize();
  paint(canvas.width, canvas.height, paintedE);

  // 移动端滚动会因地址栏收起触发 resize，防抖并跳过尺寸未变的场景
  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => resize(true), 150);
  };
  window.addEventListener('resize', onResize);
  removeResize = () => {
    clearTimeout(resizeTimer);
    window.removeEventListener('resize', onResize);
  };

  const start = performance.now();
  let themeApplied = false;

  const applyTheme = () => {
    if (themeApplied) return;
    themeApplied = true;
    config.setDark(targetDark);
  };

  const frame = (now: number) => {
    if (stopped) return;

    const elapsed = now - start;
    const moveT = Math.min(1, elapsed / DURATION_MS);
    const e = easeInOutCubic(moveT);

    if (moveT >= 1) {
      if (!themeApplied) {
        // 画布此刻仍完全不透明：主题翻转带来的重排/重绘全部藏在它后面
        applyTheme();
        raf = requestAnimationFrame(frame);
        return;
      }
      // 到这里已经是「重排完成后」的干净帧，再退场：
      // 用 CSS 过渡（合成器驱动）而不是逐帧写 opacity，主线程再忙也不会掉帧
      canvas.style.transition = `opacity ${EXIT_MS}ms linear`;
      canvas.style.opacity = '0';
      exitTimer = window.setTimeout(finish, EXIT_MS + 60);
      return;
    }

    paint(canvas.width, canvas.height, e);
    raf = requestAnimationFrame(frame);
  };

  canvas.style.opacity = '1';
  raf = requestAnimationFrame(frame);
}

function finish() {
  running = false;
  stopped = true;
  cancelAnimationFrame(raf);
  if (exitTimer) {
    clearTimeout(exitTimer);
    exitTimer = 0;
  }
  removeResize?.();
  removeResize = null;
  document.documentElement.classList.remove('is-theme-transitioning');
  active.value = false;
}

onMounted(() => {
  // 空闲时先把天空渐变帧和日月精灵烘焙好。
  // 否则第一次点切换时，这一坨（64 张渐变 + 2 张 192px 精灵）全挤在
  // 点击后的首帧里，实测会产生一次 100ms 级的长任务 —— 用户感知就是
  // 「点下去先顿一下，动画才开始」。
  const warm = () => {
    if (!skyFrames) skyFrames = buildSkyFrames();
    getSprites();
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(warm, { timeout: 2500 });
  } else {
    window.setTimeout(warm, 1500);
  }

  unsubscribe = subscribeThemeTransition((nextDark) => {
    if (running) return;
    if (config.isDark === nextDark) return;

    // 关闭过渡 / 用户偏好减少动效 → 直接切换
    if (!config.themeTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      config.setDark(nextDark);
      return;
    }

    void begin(nextDark);
  });
});

onBeforeUnmount(() => {
  unsubscribe?.();
  finish();
});
</script>

<template>
  <canvas v-if="active" ref="canvasRef" class="theme-transition" aria-hidden="true" />
</template>

<style scoped>
.theme-transition {
  position: fixed;
  inset: 0;
  z-index: 99999;
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: auto;
  /* 过渡期间锁住手势，避免误触滚动 */
  touch-action: none;
  transform: translateZ(0);
  will-change: opacity;
}
</style>
