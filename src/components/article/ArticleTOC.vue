<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import type { Heading } from '@/utils/markdown';
/**
 * ArticleTOC —— 文章目录
 *
 * 宽屏用 flex 把目录和正文排成两列：目录固定 180px，sticky 吸附在顶栏下方；
 * 窄屏隐藏侧栏，改由左下角浮动按钮打开抽屉。
 * 标题少于 2 个时完全不渲染目录，只输出正文。
 */
const props = defineProps<{ headings: Heading[] }>();

const SCROLL_SPY_OFFSET = 100;
const MANUAL_SCROLL_MS = 800;

const activeSlug = ref('');
const mobileOpen = ref(false);

let manualScrolling = false;
let manualTimer = 0;
let retryTimer = 0;

const enoughHeadings = computed(() => props.headings.length >= 2);

const LEVEL_INDENT: Record<number, string> = { 1: 'lv1', 2: 'lv2', 3: 'lv3' };

/* ---------------- 滚动高亮 ---------------- */
function releaseManual() {
  manualScrolling = false;
}

function updateActive() {
  if (manualScrolling || !props.headings.length) return;

  let next = '';
  for (const h of props.headings) {
    const el = document.getElementById(h.slug);
    if (!el) continue;
    if (el.getBoundingClientRect().top <= SCROLL_SPY_OFFSET) next = h.slug;
  }
  if (next) activeSlug.value = next;
}

/** 正文是 v-html 注入的，首次滚动前锚点可能还没在 DOM 里，逐次重试几次 */
function setupSpy(attempt = 0) {
  const ready = props.headings.some((h) => document.getElementById(h.slug));
  if (!ready && attempt < 10) {
    retryTimer = window.setTimeout(() => setupSpy(attempt + 1), 150);
    return;
  }
  updateActive();
}

function onScroll() {
  updateActive();
}

function onWheelOrTouch() {
  if (!manualScrolling) return;
  releaseManual();
  window.clearTimeout(manualTimer);
}

function selectHeading(slug: string) {
  const el = document.getElementById(slug);
  if (!el) return;

  manualScrolling = true;
  activeSlug.value = slug;
  mobileOpen.value = false;

  el.scrollIntoView({ behavior: 'smooth', block: 'start' });

  window.clearTimeout(manualTimer);
  manualTimer = window.setTimeout(releaseManual, MANUAL_SCROLL_MS);
  window.addEventListener('scrollend', releaseManual, { once: true });
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') mobileOpen.value = false;
}

onMounted(async () => {
  await nextTick();
  setupSpy();

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('keydown', onKey);
  window.addEventListener('wheel', onWheelOrTouch, { passive: true });
  window.addEventListener('touchmove', onWheelOrTouch, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('keydown', onKey);
  window.removeEventListener('wheel', onWheelOrTouch);
  window.removeEventListener('touchmove', onWheelOrTouch);
  window.clearTimeout(manualTimer);
  window.clearTimeout(retryTimer);
});
</script>

<template>
  <div class="toc-host">
    <!-- 宽屏：与正文并列的 sticky 目录列 -->
    <aside v-if="enoughHeadings" class="toc-side" aria-label="文章目录">
      <div class="toc-side__label" aria-hidden="true">// TOC</div>
      <nav>
        <ul class="toc-list">
          <li v-for="h in headings" :key="h.slug">
            <button
              type="button"
              class="toc-item"
              :class="[LEVEL_INDENT[h.level] ?? '', { 'is-active': activeSlug === h.slug }]"
              @click="selectHeading(h.slug)"
            >
              <span class="toc-item__text">{{ h.text }}</span>
            </button>
          </li>
        </ul>
      </nav>
    </aside>

    <div class="toc-content"><slot /></div>

    <!-- 窄屏：左下角浮动按钮 + 抽屉 -->
    <div v-if="enoughHeadings" class="toc-fab-wrap">
      <Transition name="toc-pop">
        <div v-if="mobileOpen" class="toc-drawer" role="dialog" aria-label="文章目录">
          <div class="toc-drawer__head">
            <span class="toc-drawer__square" aria-hidden="true" />
            目录
            <span class="toc-drawer__en">// TOC</span>
          </div>
          <div class="toc-drawer__body">
            <ul class="toc-list">
              <li v-for="h in headings" :key="h.slug">
                <button
                  type="button"
                  class="toc-item toc-item--overlay"
                  :class="[LEVEL_INDENT[h.level] ?? '', { 'is-active': activeSlug === h.slug }]"
                  @click="selectHeading(h.slug)"
                >
                  <span class="toc-item__text">{{ h.text }}</span>
                </button>
              </li>
            </ul>
          </div>
        </div>
      </Transition>

      <button
        type="button"
        class="toc-fab"
        :aria-label="mobileOpen ? '关闭文章目录' : '打开文章目录'"
        :aria-expanded="mobileOpen"
        @click="mobileOpen = !mobileOpen"
      >
        <AppIcon :name="mobileOpen ? 'close' : 'ri-list-unordered'" :size="20" />
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.toc-host {
  --toc-width: 180px;
  --toc-gap: 24px;

  display: flex;
  align-items: flex-start;
  gap: var(--toc-gap);
  min-width: 0;
}

/* ---------------- 宽屏目录列 ---------------- */
.toc-side {
  position: sticky;
  top: 60px;
  flex: 0 0 var(--toc-width);
  width: var(--toc-width);
  align-self: flex-start;
  max-height: calc(100vh - 80px);
  padding-right: 14px;
  border-right: 1px solid var(--hud-line);
  display: none;

  @media (min-width: 1280px) {
    display: block;
  }

  &__label {
    margin-bottom: 10px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.16em;
    color: var(--hud-sub);
  }
}

.toc-content {
  flex: 1 1 auto;
  min-width: 0;
}

/* ---------------- 目录项 ---------------- */
.toc-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: calc(100vh - 140px);
  overflow-y: auto;
  padding-right: 4px;
}

.toc-item {
  display: block;
  width: 100%;
  padding: 6px 8px;
  border-left: 2px solid transparent;
  font-family: var(--hud-font);
  font-size: 13px;
  line-height: 1.4;
  text-align: left;
  color: var(--hud-sub);
  cursor: pointer;
  transition:
    background-color 0.2s,
    color 0.2s,
    border-color 0.2s;

  &:hover {
    color: var(--hud-white);
    background-color: var(--hud-panel-2);
  }

  &__text {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &.is-active {
    border-left-color: var(--hud-red);
    background-color: rgb(230 57 70 / 8%);
    color: var(--hud-red);
    font-weight: 600;
  }

  &.lv1 {
    padding-left: 8px;
  }
  &.lv2 {
    padding-left: 16px;
  }
  &.lv3 {
    padding-left: 24px;
  }

  &--overlay {
    padding-top: 8px;
    padding-bottom: 8px;
  }
}

/* ---------------- 窄屏浮动 ---------------- */
.toc-fab-wrap {
  position: fixed;
  bottom: 52px;
  left: 16px;
  z-index: 40;

  @media (min-width: 1280px) {
    display: none;
  }
}

.toc-fab {
  position: relative;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--hud-red);
  color: #fff;
  background-color: var(--hud-red);
  cursor: pointer;
  transition: color 0.2s, background-color 0.2s;

  &:hover {
    color: var(--hud-red);
    background-color: var(--hud-panel);
  }
}

.toc-drawer {
  position: fixed;
  bottom: 100px;
  left: 16px;
  z-index: 50;
  width: min(18rem, calc(100vw - 2rem));
  overflow: hidden;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  font-family: var(--hud-font);

  &__head {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 10px 14px;
    border-bottom: 1px solid var(--hud-line);
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: var(--hud-white);
  }

  &__square {
    flex: none;
    width: 9px;
    height: 9px;
    background: var(--hud-red);
  }

  &__en {
    margin-left: auto;
    font-size: 10px;
    letter-spacing: 0.16em;
    color: var(--hud-sub);
  }

  &__body {
    max-height: min(52vh, 18rem);
    overflow-y: auto;
    padding: 12px;

    .toc-list {
      max-height: none;
      overflow: visible;
    }
  }
}

.toc-pop-enter-active {
  transition: opacity 0.18s ease-out, translate 0.18s ease-out;
}
.toc-pop-leave-active {
  transition: opacity 0.14s ease-in, translate 0.14s ease-in;
}
.toc-pop-enter-from,
.toc-pop-leave-to {
  opacity: 0;
  translate: 0 8px;
}
</style>
