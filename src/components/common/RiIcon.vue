<script setup lang="ts">
import { computed } from 'vue';

/**
 * RiIcon —— Remix Icon 图标封装
 *
 * 用法：
 *   <RiIcon name="home" />                     → ri-home-line
 *   <RiIcon name="home" variant="fill" />      → ri-home-fill
 *   <RiIcon name="ri-github-fill" />           → 直接传完整类名
 *   <RiIcon name="search" :size="20" color="#e63946" spin />
 *
 * 图标名可查：https://remixicon.com
 */
const props = withDefaults(
  defineProps<{
    /** 图标名，可省略 ri- 前缀，可省略 -line / -fill 后缀 */
    name: string;
    /** 未指定后缀时的默认风格 */
    variant?: 'line' | 'fill';
    /** 尺寸：数字按 px 处理，也可传 '1.2em' 等 */
    size?: number | string;
    color?: string;
    /** 旋转动画 */
    spin?: boolean;
  }>(),
  { variant: 'line', spin: false },
);

const iconClass = computed(() => {
  if (props.name.startsWith('ri-')) return props.name;
  // 已显式带后缀（-line / -fill）时不再追加
  const hasVariant = /-(line|fill)$/.test(props.name);
  return `ri-${props.name}${hasVariant ? '' : `-${props.variant}`}`;
});

const iconStyle = computed(() => {
  const style: Record<string, string> = {};
  if (props.size !== undefined && props.size !== '') {
    style.fontSize = typeof props.size === 'number' ? `${props.size}px` : props.size;
  }
  if (props.color) style.color = props.color;
  return style;
});
</script>

<template>
  <i :class="[iconClass, { 'ri-icon-spin': spin }]" :style="iconStyle" aria-hidden="true" />
</template>

<style scoped>
.ri-icon-spin {
  display: inline-block;
  animation: ri-icon-spin 1s linear infinite;
}

@keyframes ri-icon-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
