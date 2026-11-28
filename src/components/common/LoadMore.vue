<script setup lang="ts">
/**
 * LoadMore —— HUD 风格的「加载更多」按钮
 * 1px 硬边、无圆角、主题红、无阴影/位移；click 事件直接透传到根 button。
 */
import FaIcon from './FaIcon.vue';

withDefaults(
  defineProps<{
    text?: string;
  }>(),
  {
    text: '加载更多',
  }
);
</script>

<template>
  <button class="load-more" type="button">
    <span>{{ text }}</span>
    <FaIcon name="angle-down" size="12px" />
  </button>
</template>

<style scoped lang="scss">
.load-more {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 30px;
  border: 1px solid var(--hud-red);
  border-radius: 0;
  background: transparent;
  color: var(--hud-red);
  font-family: var(--hud-font);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.08em;
  transition: color 0.2s ease, background-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    background: var(--hud-red);
    color: #fff;
  }
}
</style>
