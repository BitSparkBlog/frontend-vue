<script setup lang="ts">
import { onMounted, ref } from 'vue';

/**
 * Starry —— 星空 / 粒子背景
 * 与源站 components/Starry 一致：800 个 2px 星点，CSS 3D 透视，
 * 容器 90s 一圈绕 Y 轴旋转，形成从底部中心扩散的粒子星空
 */
const starsRef = ref<HTMLElement | null>(null);

onMounted(() => {
  const el = starsRef.value;
  if (!el) return;

  // 星点全部处在同一个 preserve-3d 场景里，每个都要独立光栅化。
  // 桌面 GPU 对 800 个毫无压力，手机 GPU（尤其安卓中端）光合成就能吃掉
  // 一半帧预算，主题切换再叠一个全屏 canvas 就掉帧。
  // 窄屏上 2px 星点本来就大量重叠，降到 300 视觉密度几乎无差别。
  const STAR_COUNT = window.matchMedia('(max-width: 768px)').matches ? 300 : 800;
  const DISTANCE = 800;
  const frag = document.createDocumentFragment();

  for (let i = 0; i < STAR_COUNT; i++) {
    const star = document.createElement('div');
    star.className = 'star';

    const s = 0.2 + Math.random() * 1;
    const curR = DISTANCE + Math.random() * 300;
    star.style.transformOrigin = `0 0 ${curR}px`;
    star.style.transform =
      `translate3d(0,0,-${curR}px) ` +
      `rotateY(${Math.random() * 360}deg) ` +
      `rotateX(${Math.random() * -50}deg) ` +
      `scale(${s},${s})`;

    frag.appendChild(star);
  }

  el.appendChild(frag);
});
</script>

<template>
  <div class="starry">
    <div class="starry__overflow">
      <div ref="starsRef" class="starry__stars" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.starry {
  position: absolute;
  inset: 0;
  pointer-events: none;

  &__overflow {
    position: absolute;
    width: 100%;
    height: 180%;
    overflow: hidden;

    @media (min-width: 640px) {
      height: 160%;
    }

    @media (min-width: 768px) {
      height: 150%;
    }
  }

  &__stars {
    position: absolute;
    bottom: 0;
    left: 50%;
    transform: perspective(500px);
    transform-style: preserve-3d;
    perspective-origin: 50% 100%;
    animation: rotate-starry 90s infinite linear;
  }

  /* 动态创建的星点，需用 :deep 穿透 scoped */
  :deep(.star) {
    position: absolute;
    top: 0;
    left: 0;
    width: 2px;
    height: 2px;
    border-radius: 999px;
    background: var(--hud-starry-color);
    transform-origin: 0 0 -300px;
    transform: translate3d(0, 0, -300px);
    backface-visibility: hidden;
  }
}

@keyframes rotate-starry {
  0% {
    transform: perspective(400px) rotateZ(20deg) rotateX(-40deg) rotateY(0);
  }
  100% {
    transform: perspective(400px) rotateZ(20deg) rotateX(-40deg) rotateY(-360deg);
  }
}
</style>
