<script setup lang="ts">
/**
 * HeroTicker —— Hero 底部的滚动信息条
 * 等宽字符 + 编号组成的横带，向左无限无缝漂移。
 * 内容渲染两遍，track 平移 -50% 正好首尾相接。
 * 替代原来的 SVG 波浪，纯 transform 动画，合成层成本极低。
 */
const items = [
  { no: 'SYS-01', label: 'FRONTEND' },
  { no: 'SYS-02', label: 'BACKEND' },
  { no: 'SYS-03', label: 'ALGORITHM' },
  { no: 'SYS-04', label: 'DEVOPS' },
  { no: 'SYS-05', label: 'ARCHIVE' },
];
</script>

<template>
  <div class="hero-ticker" aria-hidden="true">
    <div class="hero-ticker__track">
      <div v-for="copy in 2" :key="copy" class="hero-ticker__group">
        <span v-for="item in items" :key="`${copy}-${item.no}`" class="hero-ticker__item">
          <span class="hero-ticker__no">{{ item.no }}</span>
          <span class="hero-ticker__label">{{ item.label }}</span>
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.hero-ticker {
  position: relative;
  z-index: 5;
  width: 100%;
  height: 34px;
  overflow: hidden;
  background: var(--hud-ticker-bg);
  border-top: 1px solid var(--hud-ticker-line);
  border-bottom: 1px solid var(--hud-ticker-line);

  &__track {
    display: flex;
    width: max-content;
    height: 100%;
    align-items: center;
    animation: hero-ticker-scroll 32s linear infinite;
    will-change: transform;
  }

  &__group {
    display: flex;
    flex: none;
    align-items: center;
  }

  &__item {
    display: inline-flex;
    align-items: baseline;
    gap: 10px;
    padding-inline: 28px;
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
    font-size: 12px;
    line-height: 34px;
    letter-spacing: 0.08em;
    white-space: nowrap;
  }

  &__no {
    color: var(--hud-red);
    font-weight: 700;
  }

  &__label {
    color: var(--hud-ticker-text);
  }
}

@keyframes hero-ticker-scroll {
  to {
    transform: translate3d(-50%, 0, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-ticker__track {
    animation: none;
  }
}
</style>
