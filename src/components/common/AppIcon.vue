<script setup lang="ts">
import { computed } from 'vue';

/**
 * AppIcon —— 全站统一图标组件（基于 Remix Icon）
 *
 * 全局注册，模板里无需 import，直接用 <AppIcon name="..." />。
 * 内置 Font Awesome 图标名 → Remix Icon 的映射表：
 * 老调用（含 mock 数据里动态绑定的图标名）无需改名，组件内部自动转换。
 *
 * 用法：
 *   <AppIcon name="heart" />
 *   <AppIcon name="arrow-up-right" :size="12" />
 *   <AppIcon name="search" variant="fill" color="#e63946" spin />
 *   <AppIcon name="ri-github-fill" />              → 直接传完整 remix 类名
 */
const props = withDefaults(
  defineProps<{
    /** 图标名：可为 Font Awesome 名、Remix Icon 名（可省 ri-/后缀）或完整 ri- 类名 */
    name: string;
    /** 尺寸：数字按 px，也可传 '1.2em' */
    size?: number | string;
    /** 颜色，缺省继承 currentColor */
    color?: string;
    /** 旋转动画 */
    spin?: boolean;
    /** 未指定映射时的线型/实心偏好；映射表已指定具体后缀的以映射为准 */
    variant?: 'line' | 'fill';
    /** 兼容旧 FaIcon 调用的 type 属性，组件内忽略 */
    type?: string;
    /** 兼容旧 FaIcon 调用的 pulse 属性 */
    pulse?: boolean;
  }>(),
  { variant: 'line', spin: false, pulse: false },
);

/**
 * Font Awesome（及项目自定义旧名）→ Remix Icon 完整类名。
 * 品牌/技术栈用 fill 保持辨识度；通用 UI 与分类用 line 贴合 HUD 线性风格。
 */
const ALIAS: Record<string, string> = {
  /* ---- 通用 UI ---- */
  xmark: 'ri-close-line',
  'angle-right': 'ri-arrow-right-s-line',
  'angle-left': 'ri-arrow-left-s-line',
  'angle-down': 'ri-arrow-down-s-line',
  'arrow-up': 'ri-arrow-up-line',
  'arrow-left': 'ri-arrow-left-line',
  'arrows-left-right': 'ri-arrow-left-right-line',
  'arrow-up-right': 'ri-arrow-right-up-line',
  'arrow-up-right-from-square': 'ri-external-link-line',
  plus: 'ri-add-line',
  check: 'ri-check-line',
  copy: 'ri-file-copy-line',
  link: 'ri-link',
  eye: 'ri-eye-line',
  'magnifying-glass': 'ri-search-line',
  'magnifying-glass-plus': 'ri-zoom-in-line',
  search: 'ri-search-line',
  bars: 'ri-menu-line',
  list: 'ri-list-unordered',
  'list-unordered': 'ri-list-unordered',
  'share-forward': 'ri-share-forward-line',
  download: 'ri-download-line',
  'arrow-left-s': 'ri-arrow-left-s-line',
  'arrow-right-s': 'ri-arrow-right-s-line',
  hashtag: 'ri-hashtag',
  tags: 'ri-price-tag-3-line',
  thumbtack: 'ri-pushpin-line',
  'location-dot': 'ri-map-pin-line',
  'map-location-dot': 'ri-map-pin-2-line',
  envelope: 'ri-mail-line',
  phone: 'ri-phone-line',
  clock: 'ri-time-line',
  'calendar-days': 'ri-calendar-line',
  'calendar-check': 'ri-calendar-check-line',
  'circle-user': 'ri-account-circle-line',
  'circle-info': 'ri-information-line',
  'shield-halved': 'ri-shield-line',
  shield: 'ri-shield-line',
  reply: 'ri-reply-line',
  'comment-dots': 'ri-chat-3-line',
  comments: 'ri-chat-3-line',
  globe: 'ri-globe-line',
  user: 'ri-user-line',
  heart: 'ri-heart-fill',
  spinner: 'ri-loader-4-line',
  'paper-plane': 'ri-send-plane-2-line',
  'layer-group': 'ri-stack-line',
  'diagram-project': 'ri-function-line',
  'chart-pie': 'ri-pie-chart-line',
  bullseye: 'ri-focus-line',
  briefcase: 'ri-briefcase-line',
  brain: 'ri-brain-line',
  'box-archive': 'ri-archive-line',
  'book-open': 'ri-book-open-line',
  bolt: 'ri-lightbulb-flash-line',
  'face-smile': 'ri-emotion-happy-line',
  'face-frown': 'ri-emotion-sad-line',
  desktop: 'ri-computer-line',
  images: 'ri-gallery-line',
  'id-card': 'ri-id-card-line',
  'graduation-cap': 'ri-graduation-cap-line',
  fire: 'ri-fire-line',
  code: 'ri-code-line',
  handshake: 'ri-shake-hands-line',
  medal: 'ri-medal-line',
  star: 'ri-star-line',
  flask: 'ri-flask-line',
  'test-tube': 'ri-test-tube-line',

  /* ---- 社交 / 技术栈（品牌，fill） ---- */
  github: 'ri-github-fill',
  gitee: 'ri-gitee-fill',
  qq: 'ri-qq-fill',
  weixin: 'ri-wechat-fill',
  weibo: 'ri-weibo-fill',
  zhihu: 'ri-zhihu-fill',
  csdn: 'ri-article-fill',
  juejin: 'ri-book-2-fill',
  vuejs: 'ri-vuejs-fill',
  react: 'ri-reactjs-fill',
  js: 'ri-javascript-fill',
  'node-js': 'ri-nodejs-fill',
  html5: 'ri-html5-fill',
  'css3-alt': 'ri-css3-fill',
  vite: 'ri-lightbulb-flash-fill',
  webpack: 'ri-stack-fill',
  sass: 'ri-palette-fill',
  wind: 'ri-tailwind-css-fill',
  'git-alt': 'ri-git-repository-fill',
  docker: 'ri-ship-fill',
  python: 'ri-code-fill',
  figma: 'ri-figma-fill',
  linux: 'ri-terminal-window-fill',
  nginx: 'ri-server-fill',
  server: 'ri-server-line',
  database: 'ri-database-line',
  blog: 'ri-article-line',
  gem: 'ri-medal-line',
  cube: 'ri-stack-line',
  codebranch: 'ri-git-branch-line',
  'code-branch': 'ri-git-branch-line',
  'laptop-code': 'ri-computer-line',
  'pen-fancy': 'ri-pen-nib-line',

  /* ---- 赞助档位 / 里程碑 ---- */
  'mug-hot': 'ri-cup-line',
  coffee: 'ri-cup-line',
  utensils: 'ri-restaurant-line',
  'drumstick-bite': 'ri-restaurant-line',
  crown: 'ri-medal-line',
  book: 'ri-book-2-line',
  flag: 'ri-flag-line',
  rocket: 'ri-rocket-line',
  trophy: 'ri-trophy-line',
  palette: 'ri-palette-line',
};

/** 解析最终 remixicon 类名 */
const iconClass = computed(() => {
  const name = props.name;
  // 已是完整 ri- 类名，原样使用
  if (name.startsWith('ri-')) return name;
  // 命中映射表
  if (ALIAS[name]) return ALIAS[name];
  // 已是带后缀的 remixicon 原生名（如 download-line），不再追加
  if (/-(line|fill)$/.test(name)) return `ri-${name}`;
  // remixicon 原生名（省了 ri- 与后缀）：按 variant 补后缀
  return `ri-${name}-${props.variant}`;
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
  <i
    :class="[iconClass, { 'app-icon--spin': spin, 'app-icon--pulse': pulse }]"
    :style="iconStyle"
    aria-hidden="true"
  />
</template>

<style scoped>
.app-icon--spin {
  display: inline-block;
  animation: app-icon-spin 1s linear infinite;
}

.app-icon--pulse {
  display: inline-block;
  animation: app-icon-spin 2s linear infinite;
}

@keyframes app-icon-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
