<script setup lang="ts">
/**
 * PageLoader —— 全屏加载页
 * 终端启动画面风格：红色方括号包裹站名、1px 进度条、红色百分比、> status.
 * 深浅模式共用 --hud-* token；进度条只改变宽度，不触发布局重排。
 */
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    /** 0 - 100 */
    progress?: number;
    /** 站名 */
    title?: string;
    /** 状态文案，模板固定带 > 前缀 */
    status?: string;
    /** true = fixed 全屏覆盖；false = 普通块级容器（由父级控制高度） */
    overlay?: boolean;
  }>(),
  {
    progress: 100,
    title: 'BitSpark',
    status: 'ready.',
    overlay: true,
  }
);

const percent = computed(() => Math.min(100, Math.max(0, Math.round(props.progress))));
</script>

<template>
  <div
    class="page-loader"
    :class="{ 'page-loader--overlay': overlay }"
    role="status"
    :aria-label="`${title} ${percent}% ${status}`"
    aria-live="polite"
  >
    <div class="page-loader__inner">
      <h1 class="page-loader__brand">
        <span class="page-loader__bracket">[</span>
        <span class="page-loader__name">{{ title }}</span>
        <span class="page-loader__bracket">]</span>
      </h1>

      <div
        class="page-loader__track"
        role="progressbar"
        :aria-valuenow="percent"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <div class="page-loader__fill" :style="{ width: `${percent}%` }" />
      </div>

      <p class="page-loader__percent">{{ percent }}%</p>
      <p class="page-loader__status">&gt; {{ status }}</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page-loader {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 200px;
  background: var(--hud-bg);

  &--overlay {
    position: fixed;
    inset: 0;
    z-index: 9999;
    min-height: 0;
  }

  &__inner {
    display: flex;
    width: 250px;
    max-width: calc(100% - 48px);
    flex-direction: column;
    align-items: center;
  }

  &__brand {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 8px;
    font-family: var(--hud-font);
    font-size: 18px;
    font-weight: 700;
    line-height: 24px;
    white-space: nowrap;
  }

  &__bracket {
    color: var(--hud-red);
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  }

  &__name {
    color: var(--hud-text);
    letter-spacing: 0.02em;
  }

  &__track {
    width: 100%;
    height: 4px;
    margin-top: 40px;
    overflow: hidden;
    border: 1px solid var(--hud-line);
    box-sizing: content-box;
  }

  &__fill {
    height: 100%;
    background: var(--hud-red);
    transition: width 0.24s ease-out;
  }

  &__percent {
    margin-top: 24px;
    color: var(--hud-red);
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
    font-size: 12px;
    font-weight: 700;
    line-height: 16px;
    letter-spacing: 0.06em;
  }

  &__status {
    margin-top: 16px;
    color: var(--hud-sub);
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
    font-size: 11px;
    line-height: 16px;
    letter-spacing: 0.04em;
  }
}
</style>
