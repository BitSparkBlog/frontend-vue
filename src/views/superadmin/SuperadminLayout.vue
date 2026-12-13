<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useRouter } from 'vue-router';
import AppIcon from '@/components/common/AppIcon.vue';
import { useConfigStore } from '@/stores/config';
import { useAdminToast } from '@/composables/useAdminToast';
import { useAdminAuth } from '@/composables/useAdminAuth';
import { useSection } from '@/composables/useSection';
import { adminComments } from '@/data/admin';

const { message: toastMessage, visible: toastVisible } = useAdminToast();
const { logout, currentUser, syncAvatar } = useAdminAuth();

const route = useRoute();
const router = useRouter();
const config = useConfigStore();
const drawerOpen = ref(false);
const sideNav = ref<HTMLElement | null>(null);

const accountName = computed(() => currentUser.value?.username || 'ADMIN');
/** 后台头像统一取个人资料设置的头像，未设置时回退首字母 */
const accountAvatar = computed(() => currentUser.value?.avatar || '');
onMounted(syncAvatar);
const accountRole = computed(() => {
  const role = currentUser.value?.role || '';
  return role ? role.toUpperCase() : 'USER';
});

function onLogout() {
  logout();
  router.replace('/superadmin/login');
}

interface NavItem {
  path: string;
  label: string;
  en: string;
  icon: string;
}
interface NavGroup {
  label: string;
  en: string;
  items: NavItem[];
}

const PREFIX = '/superadmin';
const navGroups: NavGroup[] = [
  {
    label: '概览',
    en: 'OVERVIEW',
    items: [{ path: PREFIX, label: '控制台', en: 'DASHBOARD', icon: 'ri-dashboard-line' }],
  },
  {
    label: '内容管理',
    en: 'CONTENT',
    items: [
      { path: `${PREFIX}/articles`, label: '文章管理', en: 'ARTICLES', icon: 'ri-file-list-3-line' },
      { path: `${PREFIX}/ai-write`, label: 'AI 撰写', en: 'AI_WRITE', icon: 'ri-sparkling-2-line' },
      { path: `${PREFIX}/categories`, label: '分类管理', en: 'CATEGORIES', icon: 'ri-folder-line' },
      { path: `${PREFIX}/tags`, label: '标签管理', en: 'TAGS', icon: 'ri-price-tag-3-line' },
      { path: `${PREFIX}/records`, label: '闪念管理', en: 'RECORDS', icon: 'ri-quill-pen-line' },
    ],
  },
  {
    label: '互动管理',
    en: 'ENGAGEMENT',
    items: [
      { path: `${PREFIX}/comments`, label: '评论管理', en: 'COMMENTS', icon: 'ri-chat-3-line' },
      { path: `${PREFIX}/messages`, label: '留言管理', en: 'MESSAGES', icon: 'ri-message-3-line' },
      { path: `${PREFIX}/visitors`, label: '访客列表', en: 'VISITORS', icon: 'ri-group-line' },
      { path: `${PREFIX}/payment-orders`, label: '支付订单', en: 'ORDERS', icon: 'ri-file-list-3-line' },
      { path: `${PREFIX}/wall`, label: '留言墙', en: 'WALL', icon: 'ri-sticky-note-line' },
      { path: `${PREFIX}/echoes`, label: '回声管理', en: 'ECHOES', icon: 'ri-radio-line' },
      { path: `${PREFIX}/fishpond`, label: '鱼塘管理', en: 'FISHPOND', icon: 'ri-compass-3-line' },
    ],
  },
  {
    label: '展示管理',
    en: 'DISPLAY',
    items: [
      { path: `${PREFIX}/slides`, label: '轮播图', en: 'SLIDES', icon: 'ri-slideshow-line' },
      { path: `${PREFIX}/guest-avatars`, label: '随机头像库', en: 'AVATARS', icon: 'ri-image-add-line' },
      { path: `${PREFIX}/albums`, label: '相册管理', en: 'ALBUMS', icon: 'ri-image-2-line' },
      { path: `${PREFIX}/footprints`, label: '足迹管理', en: 'FOOTPRINT', icon: 'ri-map-pin-line' },
      { path: `${PREFIX}/milestones`, label: '里程碑', en: 'MILESTONE', icon: 'ri-flag-line' },
      { path: `${PREFIX}/equipments`, label: '装备管理', en: 'EQUIPMENT', icon: 'ri-computer-line' },
      { path: `${PREFIX}/sponsors`, label: '赞助管理', en: 'SPONSORS', icon: 'ri-heart-3-line' },
    ],
  },
  {
    label: '站点管理',
    en: 'SITE',
    items: [
      { path: `${PREFIX}/profile`, label: '关于我', en: 'ABOUT_ME', icon: 'ri-user-star-line' },
      { path: `${PREFIX}/resume`, label: '简历管理', en: 'RESUME', icon: 'ri-file-user-line' },
      { path: `${PREFIX}/links`, label: '友链管理', en: 'LINKS', icon: 'ri-link' },
      { path: `${PREFIX}/accounts`, label: '账号管理', en: 'ACCOUNTS', icon: 'ri-shield-user-line' },
      { path: `${PREFIX}/payment-settings`, label: '支付配置', en: 'PAYMENT', icon: 'ri-bank-card-line' },
      { path: `${PREFIX}/baidu`, label: '百度站长', en: 'BAIDU_WEBMASTER', icon: 'ri-baidu-line' },
      { path: `${PREFIX}/indexnow`, label: 'IndexNow', en: 'INDEXNOW', icon: 'ri-seo-line' },
      { path: `${PREFIX}/sitemap`, label: '网站地图', en: 'SITEMAP', icon: 'ri-file-code-line' },
      { path: `${PREFIX}/settings`, label: '系统设置', en: 'SETTINGS', icon: 'ri-settings-3-line' },
    ],
  },
];

const currentTitle = computed(() => (route.meta.title as string) ?? '控制台');
/* 后台布局常驻，进入后台即加载评论，菜单/铃铛的待审数始终来自真实数据 */
useSection('admin/comments');
const pendingCount = computed(() => adminComments.filter((item) => item.status === 'pending').length);

/* 子页面（如文章编辑）沿用父菜单高亮；控制台根路径要求精确匹配，避免全部菜单同时亮起 */
function isNavActive(path: string) {
  return path === PREFIX ? route.path === PREFIX : route.path.startsWith(path);
}

watch(
  () => route.fullPath,
  () => {
    drawerOpen.value = false;
  }
);

/* 移动端抽屉打开时，把当前选中菜单滚到可视区（桌面端常驻无需滚动） */
watch(drawerOpen, (open) => {
  if (!open) return;
  nextTick(() => {
    const active = sideNav.value?.querySelector('.admin-side__link.is-active');
    active?.scrollIntoView({ block: 'nearest' });
  });
});
</script>

<template>
  <div class="admin-shell">
    <!-- 移动端遮罩 -->
    <div v-if="drawerOpen" class="admin-shell__scrim" @click="drawerOpen = false" />

    <!-- 左侧导航 -->
    <aside class="admin-side" :class="{ 'is-open': drawerOpen }">
      <div class="admin-side__brand">
        <div class="admin-side__logo">BS<span>//</span>ADMIN</div>
        <div class="admin-side__sub">SUPERUSER CONTROL CENTER</div>
        <button class="admin-side__close" aria-label="关闭菜单" @click="drawerOpen = false">
          <AppIcon name="ri-close-line" :size="14" />
        </button>
      </div>

      <nav ref="sideNav" class="admin-side__nav" aria-label="后台导航">
        <div v-for="(group, gi) in navGroups" :key="group.en" class="admin-side__group">
          <div class="admin-side__group-head">
            <span class="admin-side__group-no">[ {{ String(gi + 1).padStart(2, '0') }} ]</span>
            <span>{{ group.label }}</span>
            <span class="admin-side__group-en">// {{ group.en }}</span>
          </div>
          <RouterLink
            v-for="item in group.items"
            :key="item.path"
            :to="item.path"
            class="admin-side__link"
            :class="{ 'is-active': isNavActive(item.path) }"
          >
            <AppIcon :name="item.icon" :size="15" />
            <span class="admin-side__label">{{ item.label }}</span>
            <span v-if="item.en === 'COMMENTS' && pendingCount" class="admin-side__dot">{{ pendingCount }}</span>
          </RouterLink>
        </div>
      </nav>

      <div class="admin-side__foot">
        <div class="admin-side__status">
          <span class="admin-side__pulse" />
          SYSTEM ONLINE
          <span class="admin-side__version">v2.6.0</span>
        </div>
        <RouterLink to="/" class="admin-side__back">
          <AppIcon name="ri-arrow-left-s-line" :size="13" />
          返回前台
        </RouterLink>
      </div>
    </aside>

    <!-- 主区 -->
    <div class="admin-main">
      <header class="admin-topbar">
        <button class="admin-topbar__menu" aria-label="打开菜单" @click="drawerOpen = true">
          <AppIcon name="ri-menu-line" :size="18" />
        </button>
        <div class="admin-topbar__crumb">
          <span class="admin-topbar__root">SUPERADMIN</span>
          <AppIcon name="ri-arrow-right-s-line" :size="12" />
          <span class="admin-topbar__current">{{ currentTitle }}</span>
          <span class="admin-topbar__code">// {{ route.name }}</span>
        </div>
        <div class="admin-topbar__right">
          <RouterLink to="/" class="admin-topbar__icon" title="查看站点">
            <AppIcon name="ri-arrow-right-up-line" :size="16" />
          </RouterLink>
          <button class="admin-topbar__icon admin-topbar__bell" title="待处理事项">
            <AppIcon name="ri-notification-3-line" :size="16" />
            <i v-if="pendingCount" class="admin-topbar__badge">{{ pendingCount }}</i>
          </button>
          <button
            class="admin-topbar__icon"
            :title="config.isDark ? '切换浅色' : '切换深色'"
            @click="config.toggleDark()"
          >
            <AppIcon :name="config.isDark ? 'ri-sun-line' : 'ri-moon-line'" :size="16" />
          </button>
          <div class="admin-topbar__user">
            <img v-if="accountAvatar" class="admin-topbar__avatar admin-topbar__avatar--image" :src="accountAvatar" alt="管理员头像" />
            <span v-else class="admin-topbar__avatar">{{ accountName.slice(0, 1).toUpperCase() }}</span>
            <span class="admin-topbar__name">{{ accountName }}</span>
            <span class="admin-topbar__role">[ {{ accountRole }} ]</span>
          </div>
          <button class="admin-topbar__icon admin-topbar__logout" title="退出登录" @click="onLogout">
            <AppIcon name="ri-logout-box-r-line" :size="16" />
          </button>
        </div>
      </header>

      <main class="admin-content">
        <RouterView v-slot="{ Component, route: current }">
          <Transition name="admin-page" mode="out-in">
            <component :is="Component" :key="current.path" />
          </Transition>
        </RouterView>
      </main>
    </div>

    <!-- 全局操作反馈 -->
    <Transition name="admin-toast">
      <div v-if="toastVisible" class="admin-toast" role="status">
        <span>[ OK ]</span> {{ toastMessage }}
      </div>
    </Transition>
  </div>
</template>

<style scoped lang="scss">
$side-width: 232px;

.admin-shell {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: var(--hud-bg);
  color: var(--hud-text);
  font-family: var(--hud-font);

  &__scrim {
    position: fixed;
    z-index: 70;
    inset: 0;
    background: rgb(0 0 0 / 55%);
  }
}

.admin-side {
  position: relative;
  z-index: 80;
  display: flex;
  width: $side-width;
  flex: none;
  flex-direction: column;
  border-right: 1px solid var(--hud-line-2);
  background: var(--hud-panel);

  &__brand {
    position: relative;
    padding: 18px 16px 16px;
    border-bottom: 1px solid var(--hud-line-2);
  }

  &__logo {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 17px;
    font-weight: 800;
    letter-spacing: 0.05em;
    color: var(--hud-white);

    span {
      margin: 0 6px;
      color: var(--hud-red);
    }
  }

  &__sub {
    margin-top: 5px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }

  &__close {
    position: absolute;
    top: 12px;
    right: 10px;
    display: none;
    width: 26px;
    height: 26px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-red);
    color: var(--hud-red);
  }

  &__nav {
    flex: 1;
    overflow-y: auto;
    padding: 8px 0;
    /* 隐藏滚动条视觉，保留滚轮 / 触摸滚动能力 */
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
      width: 0;
      height: 0;
    }
  }

  &__group {
    margin-bottom: 10px;
  }

  &__group-head {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 9px 16px 7px;
    font-size: 11px;
    font-weight: 700;
    color: var(--hud-text);
  }

  &__group-no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-red);
  }

  &__group-en {
    margin-left: auto;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    font-weight: 400;
    color: var(--hud-sub);
  }

  &__link {
    position: relative;
    display: flex;
    min-height: 34px;
    align-items: center;
    gap: 9px;
    padding: 0 14px 0 16px;
    border-left: 2px solid transparent;
    color: var(--hud-sub);
    transition: color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease;

    &:hover,
    &:focus-visible {
      outline: none;
      color: var(--hud-text);
      background: var(--hud-panel-2);
    }

    &.is-active {
      border-left-color: var(--hud-red);
      color: var(--hud-red);
      background: var(--hud-panel-2);
    }
  }

  &__label {
    font-size: 12.5px;
  }

  &__dot {
    margin-left: auto;
    display: inline-flex;
    min-width: 16px;
    height: 16px;
    align-items: center;
    justify-content: center;
    background: var(--hud-red);
    color: #fff;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
  }

  &__foot {
    padding: 12px 16px;
    border-top: 1px solid var(--hud-line-2);
  }

  &__status {
    display: flex;
    align-items: center;
    gap: 6px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.06em;
    color: var(--hud-sub);
  }

  &__pulse {
    width: 6px;
    height: 6px;
    background: var(--hud-red);
  }

  &__version {
    margin-left: auto;
  }

  &__back {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-top: 11px;
    font-size: 11px;
    color: var(--hud-sub);

    &:hover {
      color: var(--hud-red);
    }
  }
}

.admin-main {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.admin-topbar {
  display: flex;
  height: 52px;
  flex: none;
  align-items: center;
  gap: 12px;
  padding: 0 20px;
  border-bottom: 1px solid var(--hud-line-2);
  background: var(--hud-panel);

  &__menu {
    display: none;
    align-items: center;
    justify-content: center;
    color: var(--hud-text);
  }

  &__crumb {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 7px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.06em;
  }

  &__root {
    color: var(--hud-sub);
  }

  &__current {
    font-size: 12px;
    font-weight: 700;
    color: var(--hud-white);
  }

  &__code {
    color: var(--hud-red);
  }

  &__right {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
  }

  &__icon {
    position: relative;
    display: inline-flex;
    width: 28px;
    height: 28px;
    align-items: center;
    justify-content: center;
    /* 红底方框 + 白色图标水平垂直居中，与头像方块同一套 28px 尺寸 */
    background: var(--hud-red);
    color: #fff;
    line-height: 1;
    transition: opacity 0.18s ease;

    &:hover {
      opacity: 0.82;
    }

    /* 保留键盘焦点可见：白色硬边外框，不用阴影 */
    &:focus-visible {
      outline: 1px solid var(--hud-white);
      outline-offset: 2px;
    }

    &:active {
      opacity: 0.6;
    }

  }

  /* 通知角标独立成类，避免用 i 选择器误伤 AppIcon 的图标根节点 */
  &__badge {
    position: absolute;
    top: -5px;
    right: -5px;
    display: inline-flex;
    min-width: 16px;
    height: 16px;
    align-items: center;
    justify-content: center;
    /* 面板色硬边描边环：红底角标与图标分离，不用阴影 */
    border: 2px solid var(--hud-panel);
    background: var(--hud-red);
    color: #fff;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    font-style: normal;
  }

  &__user {
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: 4px;
    padding-left: 16px;

    /* 20px 居中刻度线，替代撑满高度的 border-left */
    &::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 0;
      width: 1px;
      height: 20px;
      background: var(--hud-line);
      transform: translateY(-50%);
    }
  }

  &__avatar {
    display: inline-flex;
    flex: none;
    width: 28px;
    height: 28px;
    align-items: center;
    justify-content: center;
    background: var(--hud-red);
    color: #fff;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 12px;
    font-weight: 700;

    /* 个人资料头像：硬边直角，与 HUD 身份区一致 */
    &--image {
      object-fit: cover;
      border: 1px solid var(--hud-line);
      background: var(--hud-panel);
    }
  }

  &__name {
    font-size: 12px;
    font-weight: 700;
    color: var(--hud-white);
  }

  &__role {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.08em;
    color: var(--hud-red);
  }

  /* 会话操作与身份区之间的刻度线，形成「工具 | 身份 | 会话」三段节奏 */
  &__logout {
    position: relative;
    margin-left: 4px;

    &::before {
      content: '';
      position: absolute;
      top: 50%;
      left: -6px;
      width: 1px;
      height: 20px;
      background: var(--hud-line);
      transform: translateY(-50%);
    }
  }
}

.admin-content {
  flex: 1;
  overflow-y: auto;
  padding: 22px;
  /* 隐藏滚动条视觉，保留滚轮 / 触摸滚动能力 */
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
    width: 0;
    height: 0;
  }
}

.admin-page-enter-active,
.admin-page-leave-active {
  transition: opacity 0.18s ease;
}
.admin-page-enter-from,
.admin-page-leave-to {
  opacity: 0;
}

.admin-toast {
  position: fixed;
  z-index: 700;
  right: 24px;
  bottom: 24px;
  padding: 10px 14px;
  border: 1px solid var(--hud-red);
  background: var(--hud-panel);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  color: var(--hud-text);

  span {
    margin-right: 6px;
    font-weight: 700;
    color: var(--hud-red);
  }
}

.admin-toast-enter-active,
.admin-toast-leave-active {
  transition: opacity 0.18s ease;
}
.admin-toast-enter-from,
.admin-toast-leave-to {
  opacity: 0;
}

@media (max-width: 900px) {
  .admin-side {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    transform: translateX(-100%);
    transition: transform 0.2s ease;

    &.is-open {
      transform: translateX(0);
    }
  }

  .admin-side__close {
    display: flex;
  }

  .admin-topbar__menu {
    display: flex;
  }

  .admin-content {
    padding: 16px;
  }
}

@media (max-width: 640px) {
  .admin-topbar {
    padding: 0 12px;

    &__code,
    &__name,
    &__role,
    &__user {
      display: none;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .admin-side,
  .admin-page-enter-active,
  .admin-page-leave-active,
  .admin-topbar__icon {
    transition: none;
  }
}
</style>
