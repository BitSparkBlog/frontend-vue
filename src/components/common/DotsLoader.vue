<script setup lang="ts">
/**
 * DotsLoader —— 局部加载态
 * 三颗红色硬边方块依次亮起 + 一行终端标签，用于按钮、列表、弹窗内的等待反馈。
 * 与 PageLoader 共用 --hud-* token，深浅模式无需额外适配。
 */
withDefaults(
  defineProps<{
    /** 标签文案 */
    text?: string;
    /** 是否禁用动画（也可由 prefers-reduced-motion 自动降级） */
    paused?: boolean;
  }>(),
  {
    text: 'Dots',
    paused: false,
  }
);
</script>

<template>
  <div class="dots-loader" :class="{ 'dots-loader--paused': paused }" role="status" :aria-label="text" aria-live="polite">
    <span class="dots-loader__dots" aria-hidden="true">
      <i v-for="i in 3" :key="i" class="dots-loader__dot" :style="{ animationDelay: `${(i - 1) * 0.16}s` }" />
    </span>
    <span class="dots-loader__text">{{ text }}</span>
  </div>
</template>

<style scoped lang="scss">
.dots-loader {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;

  &__dots {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 8px;
  }

  &__dot {
    display: block;
    width: 8px;
    height: 8px;
    background: var(--hud-red);
    animation: dots-pulse 1.2s ease-in-out infinite;
  }

  &__text {
    color: var(--hud-sub);
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
    font-size: 11px;
    line-height: 16px;
    letter-spacing: 0.04em;
  }

  &--paused &__dot {
    animation-play-state: paused;
  }
}

@keyframes dots-pulse {
  0%,
  70%,
  100% {
    opacity: 0.28;
    transform: scale(0.75);
  }
  35% {
    opacity: 1;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .dots-loader__dot {
    animation: none;
    opacity: 0.7;
  }
}
</style>
