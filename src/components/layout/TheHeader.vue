<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { storeToRefs } from 'pinia';
import { useConfigStore } from '@/stores/config';
import { useSections } from '@/composables/useSection';
import { cateList, webConfig } from '@/data';
import { requestThemeTransition } from '@/utils/themeTransition';
import SidebarNav from './SidebarNav.vue';

const route = useRoute();
const config = useConfigStore();
const { isDark, sidebarOpen } = storeToRefs(config);
useSections(['site/cateList']);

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
  window.addEventListener('resize', closeCate);
  mediaQuery.addEventListener('change', onSystemTheme);
});
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('resize', closeCate);
  mediaQuery.removeEventListener('change', onSystemTheme);
});

/* ---------------- 导航配置 ---------------- */
/** 桌面端全部页面菜单平铺，不再使用「更多」二级菜单；首页与分类在模板中单独渲染 */
const pageNav = [
  { name: '标签', path: '/tags', icon: 'tags' },
  { name: '数据', path: '/data', icon: 'chart-pie' },
  { name: '相册', path: '/album', icon: 'images' },
  { name: '留言墙', path: '/wall', icon: 'thumbtack' },
  { name: '闪念', path: '/record', icon: 'bolt' },
  { name: '友链', path: '/friend', icon: 'link' },
  { name: '赞助', path: '/sponsors', icon: 'hand-heart-line' },
  { name: '足迹', path: '/footprint', icon: 'location-dot' },
  { name: '里程碑', path: '/milestone', icon: 'flag' },
  { name: '鱼塘', path: '/fishpond', icon: 'connector-line' },
  { name: '回声', path: '/echoes', icon: 'comment-dots' },
  { name: '装备', path: '/equipment', icon: 'rfid-line' },
  { name: '简历', path: '/resume', icon: 'contacts-book-3-line' },
  { name: '关于我', path: '/my', icon: 'user' },
];

function isActive(path: string) {
  return path === '/' ? route.path === '/' : route.path.startsWith(path);
}

/* ---------------- 分类下拉 ---------------- */
const cateOpen = ref(false);
const cateBtnRef = ref<HTMLButtonElement | null>(null);
const catePos = ref({ top: 0, left: 0 });
let closeTimer: ReturnType<typeof setTimeout> | null = null;

const catePanelClass = computed(() => {
  const total = cateList.length;
  if (total <= 3) return 'w-max min-w-[160px] grid-cols-1';
  if (total <= 6) return 'w-[300px] grid-cols-2';
  return 'w-[420px] grid-cols-3';
});

/** 下拉浮层挂到 body，按触发按钮定位，避免被导航横向滚动容器裁剪 */
function positionCate() {
  const rect = cateBtnRef.value?.getBoundingClientRect();
  // 紧贴按钮下沿，不留空隙：下拉面板是 Teleport 的独立元素，
  // 中间的间隙会让鼠标先触发按钮的 mouseleave，移入面板前就开始倒计时关闭。
  if (rect) catePos.value = { top: rect.bottom - 1, left: rect.left };
}
function openCate() {
  if (closeTimer) clearTimeout(closeTimer);
  positionCate();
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

/* 键盘：Esc 关闭当前菜单，焦点回到触发按钮 */
function onMenuKeydown(e: KeyboardEvent, close: () => void, trigger: HTMLElement | null) {
  if (e.key === 'Escape') {
    close();
    trigger?.focus();
  }
}

watch(() => route.path, () => {
  closeCate();
  sidebarOpen.value = false;
});

/* 卸载时清理悬停定时器，避免路由切换后回调落到已销毁组件 */
onBeforeUnmount(() => {
  if (closeTimer) clearTimeout(closeTimer);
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
        <div class="flex min-w-0 items-center gap-4">
          <RouterLink to="/" class="brand flex items-center select-none" :aria-label="webConfig.title">
            <img
              :src="brandLogoSrc"
              :alt="webConfig.title"
              class="brand__logo"
              draggable="false"
            />
          </RouterLink>

          <nav class="nav hidden items-center md:flex" @scroll="closeCate">
            <RouterLink
              to="/"
              class="nav-item"
              :class="{ 'nav-item--active': isActive('/') }"
            >
              <AppIcon name="home-9-line" class="nav-item__icon" />
              <span class="nav-item__label">首页</span>
            </RouterLink>

            <!-- 分类下拉 -->
            <div @mouseenter="openCate" @mouseleave="delayCloseCate">
              <button
                ref="cateBtnRef"
                type="button"
                class="nav-item nav-item--button"
                :aria-expanded="cateOpen"
                aria-haspopup="true"
                @focus="openCate"
                @blur="delayCloseCate"
                @keydown="onMenuKeydown($event, closeCate, $event.currentTarget as HTMLElement)"
              >
                <AppIcon name="folder" class="nav-item__icon" />
                <span class="nav-item__label">分类</span>
                <AppIcon name="angle-down" size="10px" class="nav-item__caret" :class="{ 'rotate-180': cateOpen }" />
              </button>
              <Teleport to="body">
                <Transition name="dropdown">
                  <div
                    v-show="cateOpen"
                    class="dropdown hud-frame grid gap-1 border border-[var(--hud-line)] bg-[var(--hud-panel)] p-2 pt-9"
                    :class="catePanelClass"
                    :style="{ top: `${catePos.top}px`, left: `${catePos.left}px` }"
                    role="menu"
                    @mouseenter="openCate"
                    @mouseleave="delayCloseCate"
                    @focusin="openCate"
                    @focusout="delayCloseCate"
                  >
                    <span class="dropdown__label" aria-hidden="true">// CATEGORIES</span>
                    <RouterLink
                      v-for="cate in cateList"
                      :key="cate.id"
                      :to="`/cate/${cate.id}`"
                      class="dropdown__item"
                      role="menuitem"
                    >
                      <AppIcon name="folder" class="dropdown__icon" />
                      <span class="dropdown__text">{{ cate.name }}</span>
                    </RouterLink>
                  </div>
                </Transition>
              </Teleport>
            </div>

            <RouterLink
              v-for="item in pageNav"
              :key="item.path"
              :to="item.path"
              class="nav-item"
              :class="{ 'nav-item--active': isActive(item.path) }"
            >
              <AppIcon :name="item.icon" class="nav-item__icon" />
              <span class="nav-item__label">{{ item.name }}</span>
            </RouterLink>
          </nav>
        </div>

        <!-- 右：方形边框工具按钮 -->
        <div class="ml-auto flex shrink-0 items-center justify-end gap-2">
          <button
            class="tool-btn"
            title="搜索"
            @click="config.searchOpen = true"
          >
            <AppIcon name="magnifying-glass" />
          </button>

          <button
            class="tool-btn"
            :title="isDark ? '切换到亮色' : '切换到暗色'"
            @click="toTheme()"
          >
            <AppIcon :name="isDark ? 'sun' : 'moon'" />
          </button>

          <!-- 汉堡入口只给移动端 -->
          <button class="tool-btn menu-btn" @click="sidebarOpen = true">
            <AppIcon name="bars" />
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
    max-width: 120px;
    height: 28px;
    object-fit: contain;
  }
}

/* 全部菜单平铺：窄屏可横向滚动，滚动条隐藏不影响 HUD 观感 */
.nav {
  min-width: 0;
  gap: 0;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.nav-item {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  gap: 4px;
  padding: 6px;
  border-radius: 0;
  line-height: 1.4;
  white-space: nowrap;
  transition: color 0.2s ease, background-color 0.2s ease;

  &__icon {
    flex: none;
    font-size: 12px;
    color: var(--hud-red);
  }

  &__label {
    font-size: 12px;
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

  /* 当前项：白字加粗 + 红色下划线（下划线只贴文字，不盖图标） */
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
    padding: 6px 7px;

    .nav-item__label {
      font-size: 13px;
    }
  }
}

/* 下拉面板：Teleport 到 body 并按按钮坐标定位，避免被导航滚动容器裁剪 */
.dropdown {
  /* .hud-frame 设了 position:relative，需显式拉回 fixed */
  position: fixed;
  z-index: 110;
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

      .dropdown__icon {
        color: var(--hud-red);
      }
    }

    /* 点击瞬间加深反馈 */
    &:active {
      background-color: rgb(230 57 70 / 18%);
    }
  }

  &__icon {
    flex: none;
    font-size: 12px;
    color: var(--hud-sub);
  }

  &__text {
    overflow: hidden;
    text-overflow: ellipsis;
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

/* 初始透明态：Hero 是深色图，文字/图标统一白色；导航图标与下划线保留红色 */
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

  .nav-item__icon,
  .nav-item--active .nav-item__label::after {
    border-color: var(--hud-red);
    color: var(--hud-red);
  }
}
</style>
