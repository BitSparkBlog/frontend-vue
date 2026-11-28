<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import type { Heading } from '@/utils/markdown';
import RiIcon from '../common/RiIcon.vue';

/**
 * ArticleTOC —— 文章目录
 *
 * 对齐源站的「包裹式」设计：这个组件包住正文，自己把目录抽到
 * 正文左侧的空白区域，而不是和正文并列成两栏。
 *
 * 三种形态：
 *   1. 宽屏（≥1280）且左侧够宽 → 绝对定位在正文左边，滚过 Hero 后吸附成 fixed
 *   2. 宽屏但左侧放不下 → 不显示
 *   3. 窄屏 → 左下角一个圆形浮动按钮，点开是毛玻璃抽屉
 *
 * 标题少于 2 个时完全不渲染目录，只输出正文。
 */
const props = defineProps<{ headings: Heading[] }>();

const TOC_WIDTH = 220;
const TOC_OFFSET = 48;
const VIEWPORT_MIN = 12;
const HEADER_OFFSET = 62;
const SCROLL_SPY_OFFSET = 100;
const MANUAL_SCROLL_MS = 800;

const containerRef = ref<HTMLElement | null>(null);
const canShow = ref(false);
const pinned = ref(false);
const fixedLeft = ref(0);
const activeSlug = ref('');
const mobileOpen = ref(false);

let manualScrolling = false;
let manualTimer = 0;
let retryTimer = 0;

const enoughHeadings = computed(() => props.headings.length >= 2);

const sideStyle = computed(() =>
  pinned.value
    ? { top: `${HEADER_OFFSET}px`, left: `${fixedLeft.value}px`, width: `${TOC_WIDTH}px` }
    : { top: '40px', left: `${-(TOC_WIDTH + TOC_OFFSET)}px`, width: `${TOC_WIDTH}px` },
);

const LEVEL_INDENT: Record<number, string> = { 1: 'lv1', 2: 'lv2', 3: 'lv3' };

/* ---------------- 位置计算 ---------------- */
function updateLayout() {
  const el = containerRef.value;
  if (!el || !enoughHeadings.value) {
    canShow.value = false;
    pinned.value = false;
    return;
  }

  if (window.innerWidth < 1280) {
    canShow.value = false;
    pinned.value = false;
    return;
  }

  const tocLeft = el.getBoundingClientRect().left - TOC_WIDTH - TOC_OFFSET;
  if (tocLeft < VIEWPORT_MIN) {
    canShow.value = false;
    pinned.value = false;
    return;
  }

  canShow.value = true;
  fixedLeft.value = tocLeft;

  const hero = document.getElementById('article-hero');
  pinned.value = hero ? hero.getBoundingClientRect().bottom <= HEADER_OFFSET : false;
}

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
  updateLayout();
  updateActive();
}

function onResize() {
  updateLayout();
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

let observer: ResizeObserver | null = null;

onMounted(async () => {
  await nextTick();
  updateLayout();
  setupSpy();

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('keydown', onKey);
  window.addEventListener('wheel', onWheelOrTouch, { passive: true });
  window.addEventListener('touchmove', onWheelOrTouch, { passive: true });

  if (containerRef.value) {
    observer = new ResizeObserver(updateLayout);
    observer.observe(containerRef.value);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('resize', onResize);
  window.removeEventListener('keydown', onKey);
  window.removeEventListener('wheel', onWheelOrTouch);
  window.removeEventListener('touchmove', onWheelOrTouch);
  window.clearTimeout(manualTimer);
  window.clearTimeout(retryTimer);
  observer?.disconnect();
});
</script>

<template>
  <div ref="containerRef" class="toc-host">
    <!-- 宽屏：正文左侧 -->
    <div
      v-if="enoughHeadings && canShow"
      class="toc-side"
      :class="{ 'toc-side--fixed': pinned }"
      :style="sideStyle"
    >
      <nav aria-label="文章目录">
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
    </div>

    <slot />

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
        <RiIcon :name="mobileOpen ? 'close' : 'ri-list-unordered'" :size="20" />
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.toc-host {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
}

/* ---------------- 宽屏侧栏 ---------------- */
.toc-side {
  position: absolute;
  z-index: 40;
  display: none;

  @media (min-width: 1280px) {
    display: block;
  }

  &--fixed {
    position: fixed;
  }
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
