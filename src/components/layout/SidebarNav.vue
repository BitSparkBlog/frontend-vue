<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute } from 'vue-router';
import { useConfigStore } from '@/stores/config';
import { cateList, webConfig } from '@/mock';
import { requestThemeTransition } from '@/utils/themeTransition';
const config = useConfigStore();
const { sidebarOpen, isDark } = storeToRefs(config);

const num = (i: number) => String(i).padStart(2, '0');

const navGroups = [
  {
    title: '浏览',
    en: 'BROWSE',
    items: [
      { name: '首页', path: '/', icon: 'home-9-line' },
      { name: '标签', path: '/tags', icon: 'tags' },
      { name: '数据', path: '/data', icon: 'chart-pie' },
      { name: '相册', path: '/album', icon: 'images' },
    ],
  },
  {
    title: '互动',
    en: 'INTERACT',
    items: [
      { name: '留言墙', path: '/wall', icon: 'thumbtack' },
      { name: '闪念', path: '/record', icon: 'bolt' },
      { name: '友链', path: '/friend', icon: 'link' },
      { name: '回声', path: '/echoes', icon: 'comment-dots' },
    ],
  },
  {
    title: '关于',
    en: 'ABOUT',
    items: [
      { name: '关于我', path: '/my', icon: 'user' },
      { name: '简历', path: '/resume', icon: 'contacts-book-3-line' },
      { name: '里程碑', path: '/milestone', icon: 'flag' },
      { name: '足迹', path: '/footprint', icon: 'location-dot' },
      { name: '装备', path: '/equipment', icon: 'rfid-line' },
      { name: '赞助', path: '/sponsors', icon: 'hand-heart-line' },
      { name: '鱼塘', path: '/fishpond', icon: 'connector-line' },
    ],
  },
];

const drawerEl = ref<HTMLElement | null>(null);
const scrollEl = ref<HTMLElement | null>(null);
const closeBtn = ref<HTMLButtonElement | null>(null);
const route = useRoute();
let opener: HTMLElement | null = null;

/* 当前路由精确匹配导航项，无对应项（如文章详情）则不高亮 */
function isActive(path: string) {
  return route.path === path;
}

function close() {
  sidebarOpen.value = false;
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') close();
  /* 焦点锁在抽屉内：Tab 循环，避免焦点跑到被遮住的页面 */
  if (e.key !== 'Tab' || !drawerEl.value) return;
  const focusables = drawerEl.value.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])'
  );
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

watch(sidebarOpen, async (open) => {
  if (open) {
    opener = document.activeElement as HTMLElement;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeydown);
    await nextTick();
    /* 把当前页面对应的选中菜单滚到可视区 */
    scrollEl.value?.querySelector('.nav-link.is-active')?.scrollIntoView({ block: 'nearest' });
    closeBtn.value?.focus();
  } else {
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKeydown);
    opener?.focus();
    opener = null;
  }
});

onBeforeUnmount(() => {
  document.body.style.overflow = '';
  document.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <Teleport to="body">
    <!-- 遮罩 -->
    <Transition name="mask">
      <div
        v-if="sidebarOpen"
        class="nav-mask"
        aria-hidden="true"
        @click="close"
      />
    </Transition>

    <!-- 抽屉：复用 .hud-frame 网格底 + 四角红角标 -->
    <Transition name="drawer">
      <aside
        v-if="sidebarOpen"
        ref="drawerEl"
        class="nav-drawer hud-frame"
        role="dialog"
        aria-modal="true"
        aria-label="站点导航"
      >
        <!-- 头部：站长信息（压缩版，与桌面 SidebarAuthor 同一套 HUD 语言） -->
        <div class="nav-drawer__head">
          <div class="nav-drawer__head-banner" aria-hidden="true" />

          <div class="nav-drawer__identity">
            <div class="nav-drawer__avatar-wrap">
              <img :src="webConfig.avatar" alt="" class="nav-drawer__avatar" />
            </div>
            <div class="nav-drawer__brand">
              <p class="nav-drawer__name">{{ webConfig.name }}</p>
              <p class="nav-drawer__sub">{{ webConfig.role }} · {{ webConfig.subtitle }}</p>
            </div>
          </div>

          <button ref="closeBtn" class="nav-drawer__close" aria-label="关闭导航" @click="close">
            <AppIcon name="xmark" />
          </button>

          <p class="nav-drawer__bio">{{ webConfig.bio }}</p>

          <div class="nav-drawer__meta">
            <span class="nav-drawer__meta-item">
              <AppIcon name="location-dot" />
              <span>{{ webConfig.location }}</span>
            </span>
            <a class="nav-drawer__meta-item" :href="`mailto:${webConfig.email}`">
              <AppIcon name="envelope" />
              <span>{{ webConfig.email }}</span>
            </a>
          </div>
        </div>

        <div ref="scrollEl" class="nav-drawer__scroll">
          <!-- 导航分组：// 编号 HUD 小标题 + 带编号的菜单项 -->
          <section v-for="(group, gi) in navGroups" :key="group.title" class="nav-group">
            <p class="nav-group__label">
              <span class="nav-group__mark" aria-hidden="true">//</span>
              {{ group.en }}
              <span class="nav-group__cn">{{ group.title }}</span>
            </p>
            <RouterLink
              v-for="(item, ii) in group.items"
              :key="item.path"
              :to="item.path"
              class="nav-link"
              :class="{ 'is-active': isActive(item.path) }"
              @click="close"
            >
              <span class="nav-link__num">{{ num(gi * 10 + ii + 1) }}</span>
              <AppIcon :name="item.icon" class="nav-link__icon" />
              <span class="nav-link__text">{{ item.name }}</span>
            </RouterLink>
          </section>

          <!-- 分类分组 -->
          <section class="nav-group">
            <p class="nav-group__label">
              <span class="nav-group__mark" aria-hidden="true">//</span>
              CATEGORIES
              <span class="nav-group__cn">分类</span>
            </p>
            <RouterLink
              v-for="(cate, ci) in cateList"
              :key="cate.id"
              :to="`/cate/${cate.id}`"
              class="nav-link"
              :class="{ 'is-active': isActive(`/cate/${cate.id}`) }"
              @click="close"
            >
              <span class="nav-link__num">{{ num(90 + ci + 1) }}</span>
              <AppIcon name="folder" class="nav-link__icon" />
              <span class="nav-link__text">{{ cate.name }}</span>
            </RouterLink>
          </section>
        </div>

        <!-- 底部主题切换：硬边方块按钮 -->
        <button class="nav-theme" @click="requestThemeTransition(!isDark)">
          <AppIcon :name="isDark ? 'sun' : 'moon'" />
          {{ isDark ? '切换到亮色模式' : '切换到暗色模式' }}
        </button>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
.nav-mask {
  position: fixed;
  z-index: 200;
  inset: 0;
  background: rgb(0 0 0 / 55%);
}

.nav-drawer {
  position: fixed;
  z-index: 201;
  top: 0;
  right: 0;
  display: flex;
  width: min(86vw, 340px);
  height: 100%;
  flex-direction: column;
  border-left: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  color: var(--hud-text);

  /* 头部固定在顶部，不随内容滚动 */
  &__head {
    position: relative;
    z-index: 3;
    display: flex;
    flex: none;
    flex-wrap: wrap;
    align-items: center;
    padding: 18px 18px 16px;
    overflow: hidden;
    border-bottom: 1px solid var(--hud-line);
    background-color: var(--hud-panel);
  }

  /* 与桌面站长卡同款顶部红色渐隐，颜色跟随主题 token */
  &__head-banner {
    position: absolute;
    inset: 0 0 auto 0;
    height: 100%;
    pointer-events: none;
    background: linear-gradient(
      180deg,
      color-mix(in srgb, var(--hud-red) 18%, transparent) 0%,
      color-mix(in srgb, var(--hud-red) 5%, transparent) 60%,
      transparent 100%
    );
  }

  &__identity {
    position: relative;
    z-index: 1;
    display: flex;
    width: calc(100% - 56px);
    align-items: center;
    gap: 12px;
  }

  &__avatar-wrap {
    position: relative;
    width: 48px;
    height: 48px;
    flex: none;

    &::after {
      content: '';
      position: absolute;
      right: -3px;
      bottom: -3px;
      width: 8px;
      height: 8px;
      background: var(--hud-red);
      pointer-events: none;
    }
  }

  &__avatar {
    display: block;
    width: 48px;
    height: 48px;
    flex: none;
    border: 1px solid var(--hud-red);
    border-radius: 0;
    object-fit: cover;
    background: var(--hud-panel-2);
  }

  &__brand {
    min-width: 0;
    flex: 1 1 auto;
  }

  &__name {
    overflow: hidden;
    font-size: 15px;
    font-weight: 700;
    line-height: 20px;
    color: var(--hud-white);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__sub {
    overflow: hidden;
    margin-top: 2px;
    font-size: 11px;
    line-height: 16px;
    color: var(--hud-sub);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__bio {
    position: relative;
    z-index: 1;
    display: -webkit-box;
    width: 100%;
    margin-top: 12px;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    font-size: 11px;
    line-height: 16px;
    color: var(--hud-text);
  }

  &__meta {
    position: relative;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    width: 100%;
    margin-top: 10px;
  }

  &__meta-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    line-height: 16px;
    color: var(--hud-sub) !important;
    text-decoration: none;

    i {
      font-size: 11px;
      color: var(--hud-red);
    }

    &:focus-visible {
      outline: 2px solid var(--hud-red);
      outline-offset: 2px;
    }
  }

  &__close {
    position: absolute;
    top: 18px;
    right: 18px;
    z-index: 2;
    display: inline-flex;
    width: 44px;
    height: 44px;
    flex: none;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-red);
    background: transparent;
    color: var(--hud-red);
    font-size: 16px;
    transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;

    &:hover,
    &:focus-visible {
      outline: none;
      border-color: var(--hud-red);
      background-color: rgb(230 57 70 / 8%);
    }
  }

  &__scroll {
    flex: 1 1 auto;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 18px 8px 8px;
  }
}

.nav-group {
  margin-bottom: 18px;

  &__label {
    display: flex;
    align-items: baseline;
    gap: 6px;
    padding: 0 10px 8px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    color: var(--hud-red);
  }

  &__mark {
    color: var(--hud-red);
  }

  &__cn {
    margin-left: auto;
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0;
    color: var(--hud-sub);
  }
}

.nav-link {
  display: flex;
  min-height: 44px;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-left: 2px solid transparent;
  /* 压过 hud.scss 全局 a 链接蓝色规则（其 :not 链特异性更高） */
  color: var(--hud-text) !important;
  font-size: 14px;
  transition: color 0.18s ease, background-color 0.18s ease, border-color 0.18s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    border-left-color: var(--hud-red);
    background-color: rgb(230 57 70 / 10%);
    color: var(--hud-red) !important;
  }

  &:active {
    background-color: rgb(230 57 70 / 18%);
  }

  /* 当前页面对应的菜单：左侧红条常驻，区别于 hover 的临时态 */
  &.is-active {
    border-left-color: var(--hud-red);
    background-color: rgb(230 57 70 / 10%);
    color: var(--hud-red) !important;

    .nav-link__num,
    .nav-link__icon {
      color: var(--hud-red);
    }

    .nav-link__text {
      font-weight: 700;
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
    width: 16px;
    flex: none;
    color: var(--hud-sub);
  }

  &__text {
    min-width: 0;
    flex: 1 1 auto;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.nav-theme {
  display: flex;
  min-height: 48px;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 0 18px 18px;
  border: 1px solid var(--hud-line);
  background: transparent;
  color: var(--hud-sub);
  font-size: 13px;
  transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    background-color: rgb(230 57 70 / 10%);
    color: var(--hud-red);
  }
}

.drawer-enter-active,
.drawer-leave-active {
  transition: transform 0.32s cubic-bezier(0.25, 1, 0.5, 1);
}
.drawer-enter-from,
.drawer-leave-to {
  transform: translateX(100%);
}

.mask-enter-active,
.mask-leave-active {
  transition: opacity 0.28s ease-out;
}
.mask-enter-from,
.mask-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .drawer-enter-active,
  .drawer-leave-active,
  .mask-enter-active,
  .mask-leave-active {
    transition: none;
  }
  .drawer-enter-from,
  .drawer-leave-to {
    transform: none;
  }
}
</style>
