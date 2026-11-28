<script setup lang="ts">
/**
 * PerfHud —— 真机帧率诊断面板
 *
 * 只在 URL 带 ?perf=1 时渲染，正式访问完全不存在，零开销。
 * 用途：在手机上直接看「切换主题这一秒到底跑到多少帧」。
 *
 * 三个读数：
 *   fps     —— 最近 400ms 的平均帧率
 *   worst   —— 同一窗口内最差单帧换算的帧率（看得出瞬时卡顿）
 *   longest —— 同一窗口内最长的一帧耗时（ms），> 33 就意味着掉到 30fps 以下
 *
 * 下面那个按钮是 A/B 开关：打开后给 <html> 挂 .perf-lite，
 * 通过 global.scss 里的规则冻结星空，用来确认它是不是元凶。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue';

const visible = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('perf');

const fps = ref(0);
const worst = ref(0);
const longest = ref(0);
const drops = ref(0);
const lite = ref(false);

const WINDOW_MS = 400;
const DROP_MS = 33.4;

let raf = 0;
let stopped = false;
let last = 0;
let windowStart = 0;
let frames = 0;
let worstInWindow = 9999;
let longestInWindow = 0;
let dropsInWindow = 0;

function loop(now: number) {
  if (stopped) return;

  if (!windowStart) {
    windowStart = now;
    last = now;
    raf = requestAnimationFrame(loop);
    return;
  }

  const dt = now - last;
  last = now;
  frames++;

  if (dt > longestInWindow) longestInWindow = dt;
  if (dt > DROP_MS) dropsInWindow++;
  const inst = 1000 / (dt || 1);
  if (inst < worstInWindow) worstInWindow = inst;

  const span = now - windowStart;
  if (span >= WINDOW_MS) {
    fps.value = Math.round((frames * 1000) / span);
    worst.value = Math.round(worstInWindow);
    longest.value = Math.round(longestInWindow);
    drops.value = dropsInWindow;

    frames = 0;
    windowStart = now;
    worstInWindow = 9999;
    longestInWindow = 0;
    dropsInWindow = 0;
  }

  raf = requestAnimationFrame(loop);
}

function toggleLite() {
  lite.value = !lite.value;
  document.documentElement.classList.toggle('perf-lite', lite.value);
}

onMounted(() => {
  if (!visible) return;
  raf = requestAnimationFrame(loop);
});

onBeforeUnmount(() => {
  stopped = true;
  cancelAnimationFrame(raf);
  if (lite.value) document.documentElement.classList.remove('perf-lite');
});
</script>

<template>
  <div v-if="visible" class="perf">
    <div class="perf__fps">
      <b>{{ fps }}</b>
      <span>fps</span>
    </div>
    <div class="perf__meta">
      最低 <em>{{ worst }}</em> · 最长 <em>{{ longest }}ms</em> · 掉帧 <em>{{ drops }}</em>
    </div>
    <button class="perf__btn" :class="{ 'is-on': lite }" type="button" @click="toggleLite">
      {{ lite ? '已冻结星空' : '冻结星空' }}
    </button>
  </div>
</template>

<style scoped>
.perf {
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 100001; /* 高于过渡画布的 99999，切换时也能看见读数 */
  padding: 6px 8px;
  border-radius: 8px;
  background: rgb(0 0 0 / 72%);
  color: #fff;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  line-height: 1.5;
  pointer-events: auto;
  user-select: none;
}

.perf__fps {
  display: flex;
  align-items: baseline;
  gap: 3px;

  b {
    font-size: 18px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  span {
    opacity: 0.6;
  }
}

.perf__meta {
  opacity: 0.75;

  em {
    font-style: normal;
    font-variant-numeric: tabular-nums;
    color: #ffd25a;
  }
}

.perf__btn {
  margin-top: 5px;
  padding: 3px 6px;
  border: 1px solid rgb(255 255 255 / 25%);
  border-radius: 5px;
  background: transparent;
  color: #fff;
  font-size: 10px;
}

.perf__btn.is-on {
  border-color: #e63946;
  background: #e63946;
}
</style>
