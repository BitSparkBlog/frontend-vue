<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { storeToRefs } from 'pinia';
import { useConfigStore } from '@/stores/config';
import { cateList, webConfig } from '@/mock';
import { requestThemeTransition } from '@/utils/themeTransition';
import FaIcon from '../common/FaIcon.vue';
import SidebarNav from './SidebarNav.vue';

const route = useRoute();
const config = useConfigStore();
const { isDark, sidebarOpen } = storeToRefs(config);

/** 滚动超过阈值 or 处于深色 Hero 页面 → 顶栏框体转为不透明 */
const scrolled = ref(false);
const DARK_ROUTES = [
  '/my',
  '/wall',
  '/record',
  '/equipment',
  '/tags',
  '/resume',
  '/album',
  '/fishpond',
  '/friend',
  '/echoes',
  '/sponsors',
  '/data',
  '/footprint',
  '/milestone',
];

const isDarkPage = computed(() => DARK_ROUTES.some((p) => route.path.startsWith(p)));
const solid = computed(() => scrolled.value || isDarkPage.value);

/** Logo 跟随主题：深色用白字版，浅色用黑字版 */
const brandLogoSrc = computed(() => (isDark.value ? webConfig.logoDark : webConfig.logo));

function onScroll() {
  scrolled.value = window.scrollY > 100;
}

/** 手动切换主题：交给过渡动画处理 */
function toTheme() {
  requestThemeTransition(!isDark.value);
}

/* 跟随系统主题变化 */
const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
function onSystemTheme(e: MediaQueryListEvent) {
  requestThemeTransition(e.matches);
}

onMounted(() => {
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  mediaQuery.addEventListener('change', onSystemTheme);
});
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll);
  mediaQuery.removeEventListener('change', onSystemTheme);
});

/* ---------------- 导航配置 ---------------- */
const mainNav = [
  { name: '首页', path: '/' },
  { name: '标签', path: '/tags' },
  { name: '数据', path: '/data' },
  { name: '相册', path: '/album' },
  { name: '留言墙', path: '/wall' },
  { name: '闪念', path: '/record' },
];

const moreNav = [
  { name: '友链', path: '/friend', icon: 'link' },
  { name: '赞助', path: '/sponsors', icon: 'heart' },
  { name: '足迹', path: '/footprint', icon: 'location-dot' },
  { name: '里程碑', path: '/milestone', icon: 'flag' },
  { name: '鱼塘', path: '/fishpond', icon: 'fish' },
  { name: '回声', path: '/echoes', icon: 'comment-dots' },
  { name: '装备', path: '/equipment', icon: 'headphones' },
  { name: '简历', path: '/resume', icon: 'file-lines' },
  { name: '关于我', path: '/my', icon: 'user' },
];

/** 编号 01 / 02 …，与参考图一致 */
const num = (i: number) => String(i).padStart(2, '0');
const moreNum = num(mainNav.length + 2);

/* ---------------- 分类下拉 ---------------- */
const cateOpen = ref(false);
let closeTimer: ReturnType<typeof setTimeout> | null = null;

const catePanelClass = computed(() => {
  const total = cateList.length;
  if (total <= 3) return 'w-max min-w-[160px] grid-cols-1';
  if (total <= 6) return 'w-[300px] grid-cols-2';
  return 'w-[420px] grid-cols-3';
});

function openCate() {
  if (closeTimer) clearTimeout(closeTimer);
  cateOpen.value = true;
}
function delayCloseCate() {
  if (closeTimer) clearTimeout(closeTimer);
  closeTimer = setTimeout(() => (cateOpen.value = false), 160);
}
function closeCate() {
  if (closeTimer) clearTimeout(closeTimer);
  cateOpen.value = false;
}

const moreOpen = ref(false);
let moreTimer: ReturnType<typeof setTimeout> | null = null;
function openMore() {
  if (moreTimer) clearTimeout(moreTimer);
  moreOpen.value = true;
}
function delayCloseMore() {
  if (moreTimer) clearTimeout(moreTimer);
  moreTimer = setTimeout(() => (moreOpen.value = false), 160);
}
function closeMore() {
  if (moreTimer) clearTimeout(moreTimer);
  moreOpen.value = false;
}

/* 键盘：Esc 关闭当前菜单，焦点回到触发按钮 */
function onMenuKeydown(e: KeyboardEvent, close: () => void, trigger: HTMLElement | null) {
  if (e.key === 'Escape') {
    close();
    trigger?.focus();
  }
}

watch(() => route.path, () => {
  closeCate();
  closeMore();
  sidebarOpen.value = false;
});

/* 卸载时清理悬停定时器，避免路由切换后回调落到已销毁组件 */
onBeforeUnmount(() => {
  if (closeTimer) clearTimeout(closeTimer);
  if (moreTimer) clearTimeout(moreTimer);
});
</script>

<template>
  <header
    class="fixed top-0 left-0 right-0 z-[100] h-[60px] border-b transition-colors duration-300"
    :class="solid
      ? 'header--solid border-[var(--hud-line)]'
      : 'header--light border-transparent bg-transparent'"
  >
    <!-- 全宽背景 + 中间 1200px 可用区（顶栏保留 --padded 留白） -->
    <div class="container-page container-page--padded flex h-full items-center gap-4">
        <!-- 左：Logo + 桌面导航 -->
        <div class="flex min-w-0 items-center gap-6">
          <RouterLink to="/" class="brand flex items-center select-none" :aria-label="webConfig.title">
            <img
              :src="brandLogoSrc"
              :alt="webConfig.title"
              class="brand__logo"
              draggable="false"
            />
          </RouterLink>

          <nav class="nav hidden items-center md:flex">
            <RouterLink
              to="/"
              class="nav-item"
              :class="{ 'nav-item--active': route.path === '/' }"
            >
              <span class="nav-item__num">01</span>
              <span class="nav-item__label">首页</span>
            </RouterLink>

            <!-- 分类下拉 -->
            <div class="relative" @mouseenter="openCate" @mouseleave="delayCloseCate">
              <button
                type="button"
                class="nav-item nav-item--button"
                :aria-expanded="cateOpen"
                aria-haspopup="true"
                @focus="openCate"
                @blur="delayCloseCate"
                @keydown="onMenuKeydown($event, closeCate, $event.currentTarget as HTMLElement)"
              >
                <span class="nav-item__num">02</span>
                <span class="nav-item__label">分类</span>
                <FaIcon name="angle-down" size="10px" class="nav-item__caret" :class="{ 'rotate-180': cateOpen }" />
              </button>
              <Transition name="dropdown">
                <div
                  v-show="cateOpen"
                  class="dropdown hud-frame absolute left-0 top-full mt-2 grid gap-1 border border-[var(--hud-line)] bg-[var(--hud-panel)] p-2 pt-9"
                  :class="catePanelClass"
                  role="menu"
                  @focusin="openCate"
                  @focusout="delayCloseCate"
                >
                  <span class="dropdown__label" aria-hidden="true">// CATEGORIES</span>
                  <RouterLink
                    v-for="(cate, i) in cateList"
                    :key="cate.id"
                    :to="`/cate/${cate.id}`"
                    class="dropdown__item"
                    role="menuitem"
                  >
                    <span class="dropdown__num">{{ num(i + 1) }}</span>
                    <span class="dropdown__text">{{ cate.name }}</span>
                  </RouterLink>
                </div>
              </Transition>
            </div>

            <RouterLink
              v-for="(item, i) in mainNav.slice(1)"
              :key="item.path"
              :to="item.path"
              class="nav-item"
              :class="{ 'nav-item--active': route.path.startsWith(item.path) }"
            >
              <span class="nav-item__num">{{ num(i + 3) }}</span>
              <span class="nav-item__label">{{ item.name }}</span>
            </RouterLink>

            <!-- 更多 -->
            <div class="relative" @mouseenter="openMore" @mouseleave="delayCloseMore">
              <button
                type="button"
                class="nav-item nav-item--button"
                :aria-expanded="moreOpen"
                aria-haspopup="true"
                @focus="openMore"
                @blur="delayCloseMore"
                @keydown="onMenuKeydown($event, closeMore, $event.currentTarget as HTMLElement)"
              >
                <span class="nav-item__num">{{ moreNum }}</span>
                <span class="nav-item__label">更多</span>
                <FaIcon name="angle-down" size="10px" class="nav-item__caret" />
              </button>
              <Transition name="dropdown">
                <div
                  v-show="moreOpen"
                  class="dropdown hud-frame dropdown--list absolute left-0 top-full mt-2 w-[210px] border border-[var(--hud-line)] bg-[var(--hud-panel)] p-2 pt-9"
                  role="menu"
                  @focusin="openMore"
                  @focusout="delayCloseMore"
                >
                  <span class="dropdown__label" aria-hidden="true">// MORE</span>
                  <RouterLink
                    v-for="(item, i) in moreNav"
                    :key="item.path"
                    :to="item.path"
                    class="dropdown__item"
                    role="menuitem"
                  >
                    <span class="dropdown__num">{{ num(i + 1) }}</span>
                    <FaIcon :name="item.icon" size="12px" class="dropdown__icon" />
                    <span class="dropdown__text">{{ item.name }}</span>
                  </RouterLink>
                </div>
              </Transition>
            </div>
          </nav>
        </div>

        <!-- 右：方形边框工具按钮 -->
        <div class="ml-auto flex flex-1 items-center justify-end gap-2">
          <button
            class="tool-btn"
            title="搜索"
            @click="config.searchOpen = true"
          >
            <FaIcon name="magnifying-glass" />
          </button>

          <button
            class="tool-btn"
            :title="isDark ? '切换到亮色' : '切换到暗色'"
            @click="toTheme()"
          >
            <FaIcon :name="isDark ? 'sun' : 'moon'" />
          </button>

          <!-- 汉堡入口只给移动端 -->
          <button class="tool-btn menu-btn" @click="sidebarOpen = true">
            <FaIcon name="bars" />
          </button>
        </div>
    </div>

    <SidebarNav />
  </header>
</template>

<style scoped lang="scss">
.brand {
  &__logo {
    display: block;
    width: auto;
    max-width: 150px;
    height: 28px;
    object-fit: contain;
  }
}

.nav {
  gap: 2px;
}

.nav-item {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  gap: 5px;
  padding: 6px 9px;
  border-radius: 0;
  line-height: 1.4;
  white-space: nowrap;
  transition: color 0.2s ease, background-color 0.2s ease;

  &__num {
    font-size: 10px;
    font-weight: 600;
    color: var(--hud-red);
    font-variant-numeric: tabular-nums;
  }

  &__label {
    font-size: 13px;
    color: var(--hud-sub);
    transition: color 0.2s ease;
  }

  &__caret {
    margin-left: 1px;
    color: var(--hud-sub);
    transition: transform 0.2s ease;
  }

  &:hover &__label {
    color: var(--hud-red);
  }

  /* 下拉触发器是 <button>，清掉浏览器默认背景/边框 */
  &--button {
    background: transparent;
    border: 0;
    border-radius: 0;
    cursor: pointer;
    font: inherit;

    &:focus-visible {
      outline: 2px solid var(--hud-red);
      outline-offset: 2px;
    }
  }

  /* 当前项：白字加粗 + 红色下划线（下划线只贴文字，不盖编号） */
  &--active {
    .nav-item__label {
      position: relative;
      font-weight: 700;
      color: var(--hud-white);

      &::after {
        content: '';
        position: absolute;
        right: 0;
        bottom: -3px;
        left: 0;
        height: 2px;
        background-color: var(--hud-red);
      }
    }
  }

  @media (min-width: 1024px) {
    padding: 6px 11px;

    .nav-item__label {
      font-size: 14px;
    }
  }
}

/* 下拉面板：复用 .hud-frame 的网格底 + 四角红角标，与分类卡/侧边栏同源 */
.dropdown {
  /* .hud-frame 设了 position:relative，会覆盖 Tailwind 的 absolute，需显式拉回 */
  position: absolute;
  z-index: 10;
  box-shadow: 0 8px 24px -12px rgb(0 0 0 / 28%);

  /* .hud-frame::before 的角标 inset 4px，标题栏放在其内侧不遮挡 */
  &__label {
    position: absolute;
    top: 10px;
    left: 14px;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.1em;
    color: var(--hud-red);
  }

  &__item {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 7px;
    padding: 9px 10px;
    border-left: 2px solid transparent;
    border-radius: 0;
    font-size: 13px;
    line-height: 1.3;
    /* 压过 hud.scss 全局 a 链接蓝色规则（其 :not 链特异性更高） */
    color: var(--hud-text) !important;
    white-space: nowrap;
    transition: color 0.18s ease, background-color 0.18s ease, border-color 0.18s ease;

    /* 键盘焦点：红色左边框 + 淡红底，鼠标 hover 同款 */
    &:hover,
    &:focus-visible {
      outline: none;
      border-left-color: var(--hud-red);
      background-color: rgb(230 57 70 / 10%);
      color: var(--hud-red) !important;

      .dropdown__num,
      .dropdown__icon {
        color: var(--hud-red);
      }
    }

    /* 点击瞬间加深反馈 */
    &:active {
      background-color: rgb(230 57 70 / 18%);
    }
  }

  &__num {
    flex: none;
    font-size: 10px;
    font-weight: 600;
    color: var(--hud-sub);
    font-variant-numeric: tabular-nums;
  }

  &__icon {
    flex: none;
    width: 14px;
    color: var(--hud-sub);
  }

  &__text {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &--list &__item {
    padding-block: 7px;
  }
}

/* 下拉动效：指数缓出，只动 transform/opacity（60fps） */
.dropdown-enter-active {
  transition: opacity 0.2s cubic-bezier(0.25, 1, 0.5, 1), transform 0.2s cubic-bezier(0.25, 1, 0.5, 1);
}
.dropdown-leave-active {
  transition: opacity 0.14s ease-in, transform 0.14s ease-in;
}
.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-5px) scale(0.98);
  transform-origin: top left;
}

/* 尊重减少动效偏好 */
@media (prefers-reduced-motion: reduce) {
  .dropdown-enter-active,
  .dropdown-leave-active {
    transition: none;
  }
  .dropdown-enter-from,
  .dropdown-leave-to {
    transform: none;
  }
}

.tool-btn {
  display: inline-flex;
  width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--hud-line);
  border-radius: 0;
  color: var(--hud-text);
  font-size: 14px;
  transition: border-color 0.2s ease, color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
    color: var(--hud-red);
  }
}

/* 桌面端隐藏汉堡：导航在 md(768) 起展开 */
.menu-btn {
  @media (min-width: 768px) {
    display: none;
  }
}

/* 滚动/深色页：半透明磨砂面板，色值走主题 token，深浅模式通用 */
.header--solid {
  background-color: color-mix(in srgb, var(--hud-panel) 80%, transparent);
  -webkit-backdrop-filter: blur(16px) saturate(140%);
  backdrop-filter: blur(16px) saturate(140%);
}

/* 初始透明态：Hero 是深色图，文字/图标统一白色；编号与下划线保留红色 */
.header--light {
  .nav-item__label,
  .nav-item__caret,
  .tool-btn {
    color: #fff;
  }

  .tool-btn {
    border-color: rgb(255 255 255 / 45%);

    &:hover {
      border-color: var(--hud-red);
      color: var(--hud-red);
    }
  }

  .nav-item__num,
  .nav-item--active .nav-item__label::after {
    border-color: var(--hud-red);
    color: var(--hud-red);
  }
}
</style>
