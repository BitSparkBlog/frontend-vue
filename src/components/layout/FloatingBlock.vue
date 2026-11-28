<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useConfigStore } from '@/stores/config';
import { scrollToTop } from '@/utils';
import { requestThemeTransition } from '@/utils/themeTransition';
import FaIcon from '../common/FaIcon.vue';

/**
 * FloatingBlock —— 右下角快捷操作面板
 * 主按钮为 44×44 红底硬边方块，展开后 4 个操作以 HUD 方块竖直向上列开。
 */
const config = useConfigStore();
const open = computed({
  get: () => config.floatOpen,
  set: (v: boolean) => (config.floatOpen = v),
});

const showTop = ref(false);
function onScroll() {
  showTop.value = window.scrollY > 400;
}
onMounted(() => {
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
});
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll));

const actions = [
  { key: 'theme', icon: 'palette', label: '切换主题' },
  { key: 'search', icon: 'magnifying-glass', label: '搜索' },
  { key: 'rss', icon: 'rss', label: '订阅', brand: true },
  { key: 'top', icon: 'arrow-up', label: '回到顶部' },
];

/**
 * 竖直列式排布：44px 方块 + 10px 间距。
 * 第一项底部距主按钮顶 12px，与项间间距一致。
 */
const ITEM_SIZE = 44;
const ITEM_GAP = 10;
const ITEM_PITCH = ITEM_SIZE + ITEM_GAP;
const ITEM_START = 56;

function itemStyle(index: number) {
  return {
    '--offset-y': `${ITEM_START + index * ITEM_PITCH}px`,
    '--delay': `${index * 45}ms`,
  };
}

function handle(key: string) {
  if (key === 'theme') requestThemeTransition(!config.isDark);
  else if (key === 'search') config.searchOpen = true;
  else if (key === 'rss') window.open('/rss.xml', '_blank');
  else scrollToTop();
  open.value = false;
}
</script>

<template>
  <div class="fab fixed bottom-[52px] right-6 z-[90]" :class="{ 'fab-open': open }">
    <!-- 展开项：竖直一列，从主按钮向上依次弹出 -->
    <button
      v-for="(item, index) in actions"
      :key="item.key"
      class="ring-item"
      :style="itemStyle(index)"
      :title="item.label"
      :aria-label="item.label"
      :aria-hidden="!open"
      :tabindex="open ? 0 : -1"
      @click="handle(item.key)"
    >
      <FaIcon :name="item.icon" :type="item.brand ? 'brand' : 'solid'" />
    </button>

    <!-- 主按钮：展开后 plus 旋转 45° 变关闭叉 -->
    <button
      class="main-btn"
      :class="{ 'main-btn--open': open }"
      :title="open ? '收起快捷操作' : '快捷操作'"
      :aria-label="open ? '收起快捷操作' : '展开快捷操作'"
      :aria-expanded="open"
      @click="open = !open"
    >
      <FaIcon name="plus" />
    </button>

    <!-- 回到顶部（独立） -->
    <Transition name="fade">
      <button
        v-if="showTop && !open"
        class="top-btn"
        title="回到顶部"
        aria-label="回到顶部"
        @click="scrollToTop()"
      >
        <FaIcon name="arrow-up" />
      </button>
    </Transition>
  </div>
</template>

<style scoped lang="scss">
.main-btn {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--hud-red);
  border-radius: 0;
  background-color: var(--hud-red);
  color: #fff;
  font-size: 16px;
  transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), filter 0.2s ease;

  &--open {
    transform: rotate(45deg);
  }

  &:hover {
    filter: brightness(1.1);
  }
}

.ring-item {
  position: absolute;
  right: 0;
  bottom: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--hud-line);
  border-radius: 0;
  background-color: var(--hud-panel);
  color: var(--hud-red);
  font-size: 15px;
  /* 收起态：缩在主按钮里，不可点也不可聚焦 */
  opacity: 0;
  transform: translateY(0) scale(0.6);
  pointer-events: none;
  transition:
    transform 0.34s cubic-bezier(0.22, 1, 0.36, 1) var(--delay, 0ms),
    opacity 0.22s ease var(--delay, 0ms),
    border-color 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease;

  .fab-open & {
    opacity: 1;
    transform: translateY(calc(-1 * var(--offset-y))) scale(1);
    pointer-events: auto;

    &:hover {
      border-color: var(--hud-red);
      background-color: var(--hud-red);
      color: #fff;
      transform: translateY(calc(-1 * var(--offset-y))) scale(1.08);
    }
  }
}

.top-btn {
  position: absolute;
  right: 0;
  bottom: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--hud-line);
  border-radius: 0;
  background-color: var(--hud-panel);
  color: var(--hud-red);
  font-size: 15px;
  transition: border-color 0.2s ease, background-color 0.2s ease, color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
    background-color: var(--hud-red);
    color: #fff;
  }
}

.main-btn,
.ring-item,
.top-btn {
  &:focus-visible {
    outline: 2px solid var(--hud-red);
    outline-offset: 2px;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .main-btn,
  .ring-item,
  .top-btn,
  .fade-enter-active,
  .fade-leave-active {
    transition: none;
  }

  .fab-open .ring-item:hover {
    transform: translateY(calc(-1 * var(--offset-y)));
  }
}
</style>
