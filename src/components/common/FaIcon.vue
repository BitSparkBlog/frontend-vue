<script setup lang="ts">
import { computed } from 'vue';

/**
 * FaIcon —— Font Awesome 图标封装
 * 替代源站的 react-icons，通过 CSS 类名渲染
 *
 * 用法：
 *   <FaIcon name="github" type="brand" />
 *   <FaIcon name="heart" type="solid" class="text-red-500" />
 *
 * 注意：Font Awesome 6 的品牌族类名是 `fa-brands`（复数）。
 * 老写法 `fa-brand` 在 FA6 里没有任何对应规则，图标字体不会生效，
 * `::before` 也不会生成内容，页面上只剩一个空圆（页脚社交、技术栈都踩过）。
 */
const props = withDefaults(
  defineProps<{
    name: string;
    type?: 'solid' | 'regular' | 'brand';
    size?: number | string;
    spin?: boolean;
    pulse?: boolean;
  }>(),
  {
    type: 'solid',
    spin: false,
    pulse: false,
  }
);

/**
 * Font Awesome Free 里没有的中国互联网品牌，退到语义最接近的实心图标。
 * 不映射的话这一类图标会静默渲染成空圆（`::before` 不生成内容）。
 */
const SOLID_ALIAS: Record<string, string> = {
  gitee: 'code-branch',
  csdn: 'blog',
  juejin: 'gem',
  zhihu: 'comments',
  weibo: 'comment-dots',
  vite: 'bolt',
  webpack: 'cube',
};

const resolved = computed(() => {
  const alias = SOLID_ALIAS[props.name];
  return alias ? { type: 'solid' as const, name: alias } : { type: props.type, name: props.name };
});

const familyClass = computed(() => (resolved.value.type === 'brand' ? 'fa-brands' : `fa-${resolved.value.type}`));
</script>

<template>
  <i
    :class="[familyClass, `fa-${resolved.name}`, { 'fa-spin': spin, 'fa-pulse': pulse }]"
    :style="size ? { fontSize: typeof size === 'number' ? `${size}px` : size } : undefined"
    aria-hidden="true"
  />
</template>
