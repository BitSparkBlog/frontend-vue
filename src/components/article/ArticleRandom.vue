<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Article } from '@/types';
import { articleList } from '@/data';
import EmptyState from '@/components/common/EmptyState.vue';

/**
 * ArticleRandom —— 随机推荐
 * 仪器读取舱：标题状态条 + 取景视窗 + 分段刻度尺连成一台硬边设备。
 * 方向由视窗两侧按钮就地反馈，进度由底部刻度尺反馈，换批有交错入场。
 */
const props = defineProps<{ currentId?: string }>();

const PAGE_SIZE = 8;
const GAP = 14;

const scroller = ref<HTMLElement | null>(null);
const cards = ref<Article[]>([]);
const activeIndex = ref(0);
const batchKey = ref(0);
const canPrev = ref(false);
const canNext = ref(false);

const pad = (value: number, len = 2) => String(value).padStart(len, '0');
const shortDate = (value?: string) => value?.slice(0, 10) || 'NO DATE';
const reads = (value?: number) => (value ? pad(value, 3) : '---');

/** 到边界则收起对应方向按钮，替代原生滚动条的就地反馈 */
function updateEdges() {
  const el = scroller.value;
  if (!el) return;
  canPrev.value = el.scrollLeft > 2;
  canNext.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
}

function shuffle() {
  const pool = articleList.filter((item) => String(item.id) !== String(props.currentId ?? ''));

  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  cards.value = pool.slice(0, PAGE_SIZE);
  batchKey.value += 1;
  activeIndex.value = 0;
  nextTick(() => {
    if (scroller.value) scroller.value.scrollLeft = 0;
    updateEdges();
  });
}

/* 文章列表异步到达后重抽，避免初始化时取到空数组 */
const articleIds = computed(() => articleList.map((item) => item.id).join('|'));
watch([articleIds, () => props.currentId], shuffle, { immediate: true });

function scrollStep() {
  const card = scroller.value?.querySelector<HTMLElement>('.random__card');
  return card ? card.offsetWidth + GAP : 0;
}

function move(direction: -1 | 1) {
  const element = scroller.value;
  const step = scrollStep();
  if (!element || !step) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element.scrollBy({ left: direction * step, behavior: reduceMotion ? 'auto' : 'smooth' });
}

function onScroll() {
  const element = scroller.value;
  const step = scrollStep();
  if (!element || !step) return;

  activeIndex.value = Math.min(
    cards.value.length - 1,
    Math.max(0, Math.round(element.scrollLeft / step)),
  );
  updateEdges();
}

onMounted(() => {
  updateEdges();
  window.addEventListener('resize', updateEdges);
});
onBeforeUnmount(() => window.removeEventListener('resize', updateEdges));
</script>

<template>
  <section v-if="cards.length" class="random hud-frame" aria-labelledby="random-heading">
    <header class="random__head">
      <span class="random__square" aria-hidden="true" />
      <h3 id="random-heading" class="random__title">随机推荐</h3>
      <span class="random__en">// RANDOM_ACCESS</span>
      <button
        class="random__shuffle"
        type="button"
        title="换一批推荐"
        aria-label="换一批随机推荐"
        @click="shuffle"
      >
        <AppIcon name="ri-shuffle-line" :size="13" />
        <span>RESHUFFLE</span>
      </button>
      <span class="random__count">[ {{ pad(cards.length) }} ]</span>
    </header>

    <div class="random__viewport">
      <button
        v-show="canPrev"
        class="random__edge random__edge--prev"
        type="button"
        title="向左浏览"
        aria-label="向左浏览推荐文章"
        @click="move(-1)"
      >
        <AppIcon name="arrow-left-s" :size="14" />
      </button>

      <div
        ref="scroller"
        class="random__scroller hide_sliding"
        role="region"
        aria-label="随机推荐文章"
        tabindex="0"
        @scroll.passive="onScroll"
        @keydown.left.prevent="move(-1)"
        @keydown.right.prevent="move(1)"
      >
        <div :key="batchKey" class="random__track">
          <RouterLink
            v-for="(item, i) in cards"
            :key="item.id"
            :to="`/article/${item.id}`"
            class="random__card"
            :style="{ animationDelay: `${i * 45}ms` }"
            :aria-label="`阅读文章：${item.title}`"
          >
            <div class="random__media" :class="{ 'random__media--plain': !item.cover }">
              <img
                v-if="item.cover"
                :src="item.cover"
                :alt="item.title"
                loading="lazy"
                class="random__img"
              />
              <template v-else>
                <span class="random__ghost" aria-hidden="true">{{ pad(i + 1) }}</span>
                <span class="random__signal" aria-hidden="true">NO COVER // TEXT ONLY</span>
              </template>
              <span class="random__veil" aria-hidden="true" />
              <span class="random__scan" aria-hidden="true" />

              <span class="random__no">{{ pad(i + 1) }}</span>
              <span v-if="item.cateList?.[0]" class="random__cate">{{ item.cateList[0].name }}</span>

              <div class="random__foot">
                <h4 class="random__caption">{{ item.title }}</h4>
                <p class="random__meta">
                  <span>{{ reads(item.readCount) }} READS</span>
                  <span>{{ shortDate(item.createTime) }}</span>
                </p>
              </div>
            </div>
          </RouterLink>
        </div>
      </div>

      <button
        v-show="canNext"
        class="random__edge random__edge--next"
        type="button"
        title="向右浏览"
        aria-label="向右浏览推荐文章"
        @click="move(1)"
      >
        <AppIcon name="arrow-right-s" :size="14" />
      </button>
    </div>

    <footer class="random__nav">
      <span class="random__progress">{{ pad(activeIndex + 1) }} / {{ pad(cards.length) }}</span>
      <span class="random__rail" aria-hidden="true">
        <span
          v-for="i in cards.length"
          :key="i"
          class="random__tick"
          :class="{ 'is-active': i - 1 === activeIndex }"
        />
      </span>
      <span class="random__hint">SCROLL / DRAG</span>
    </footer>
  </section>

  <EmptyState v-else compact text="暂无可推荐文章" hint="发布更多文章后自动随机抽取" />
</template>

<style scoped lang="scss">
.random {
  margin-top: 2rem;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);

  &__head {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding: 10px 14px;
    border-bottom: 1px solid var(--hud-line);
    background-color: var(--hud-panel-2);
    font-family: var(--hud-font);
  }

  &__square {
    flex: none;
    width: 10px;
    height: 10px;
    background: var(--hud-red);
  }

  &__title {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.06em;
    line-height: 1;
    color: var(--hud-white);
  }

  &__en {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.16em;
    color: var(--hud-sub);
  }

  &__shuffle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-left: auto;
    padding: 5px 8px;
    border: 1px solid var(--hud-line-2);
    background: transparent;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.12em;
    line-height: 1;
    color: var(--hud-sub);
    cursor: pointer;
    transition: border-color 0.2s, color 0.2s;

    &:hover {
      border-color: var(--hud-red);
      color: var(--hud-red);
    }

    &:focus-visible {
      outline: 1px solid var(--hud-red);
      outline-offset: 2px;
    }

    span {
      @media (max-width: 639px) {
        display: none;
      }
    }
  }

  &__count {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.1em;
    color: var(--hud-red);
    white-space: nowrap;
  }

  &__viewport {
    position: relative;
    padding: 12px 0;
  }

  /* 方向按钮就位到视窗两侧：无原生滚动条也能就地判断与操作 */
  &__edge {
    position: absolute;
    z-index: 4;
    top: 50%;
    translate: 0 -50%;
    display: grid;
    place-items: center;
    width: 30px;
    height: 46px;
    border: 1px solid var(--hud-line-2);
    background-color: var(--hud-panel);
    color: var(--hud-sub);
    cursor: pointer;
    transition: border-color 0.2s, color 0.2s;

    &:hover {
      border-color: var(--hud-red);
      color: var(--hud-red);
    }

    &:focus-visible {
      outline: 1px solid var(--hud-red);
      outline-offset: 2px;
    }

    &--prev {
      left: 0;
    }

    &--next {
      right: 0;
    }
  }

  &__scroller {
    overflow-x: auto;
    overscroll-behavior-inline: contain;
    scroll-padding-inline: 14px;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
    padding-inline: 14px;

    &:focus-visible {
      outline: 1px solid var(--hud-red);
      outline-offset: -1px;
    }
  }

  &__track {
    display: flex;
    gap: 14px;
    min-width: min-content;
  }

  &__card {
    flex: none;
    display: block;
    width: 268px;
    padding: 6px;
    border: 1px solid var(--hud-line-2);
    background-color: var(--hud-panel);
    cursor: pointer;
    scroll-snap-align: start;
    animation: random-card-in 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
    transition: border-color 0.2s;

    &:hover {
      border-color: var(--hud-red);

      .random__img {
        scale: 1.04;
      }

      .random__no {
        color: var(--hud-on-media);
        background: var(--hud-red);
        border-color: var(--hud-red);
      }

      .random__ghost,
      .random__caption {
        color: var(--hud-on-media-red);
      }
    }

    @media (max-width: 639px) {
      width: 236px;
    }
  }

  &__media {
    position: relative;
    width: 100%;
    height: 164px;
    overflow: hidden;
    background-color: var(--hud-media-fallback);
  }

  &__media--plain {
    background-color: var(--hud-panel-2);

    &::before,
    &::after {
      content: '';
      position: absolute;
      pointer-events: none;
      background: var(--hud-line-2);
    }

    &::before {
      top: 50%;
      right: 0;
      left: 0;
      height: 1px;
    }

    &::after {
      top: 0;
      bottom: 0;
      left: 50%;
      width: 1px;
    }
  }

  &__img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: scale 0.5s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &__ghost {
    position: absolute;
    top: 50%;
    left: 50%;
    translate: -50% -50%;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 72px;
    font-weight: 700;
    letter-spacing: -0.08em;
    line-height: 1;
    color: var(--hud-line-2);
    pointer-events: none;
    transition: color 0.2s;
  }

  &__signal {
    position: absolute;
    top: calc(50% + 44px);
    right: 0;
    left: 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.18em;
    text-align: center;
    color: var(--hud-sub);
    pointer-events: none;
  }

  /* 图片上的文字遮罩固定走深色渐变，保证白字可读（不跟随主题背景） */
  &__veil {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(
      180deg,
      rgb(0 0 0 / 48%) 0%,
      rgb(0 0 0 / 12%) 32%,
      rgb(0 0 0 / 80%) 100%
    );
  }

  /* 极淡扫描线，呼应 HUD 终端质感 */
  &__scan {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0.14;
    background: repeating-linear-gradient(
      0deg,
      transparent 0 3px,
      rgb(0 0 0 / 55%) 3px 4px
    );
  }

  &__no {
    position: absolute;
    top: 10px;
    left: 10px;
    z-index: 3;
    padding: 3px 6px;
    border: 1px solid rgb(255 255 255 / 32%);
    background: rgb(0 0 0 / 58%);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
    line-height: 1;
    color: var(--hud-red);
    transition: color 0.2s, background-color 0.2s, border-color 0.2s;
  }

  &__cate {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 3;
    max-width: calc(100% - 60px);
    overflow: hidden;
    padding: 3px 6px;
    border: 1px solid rgb(255 255 255 / 32%);
    background: rgb(0 0 0 / 58%);
    font-size: 10px;
    letter-spacing: 0.06em;
    line-height: 1;
    color: var(--hud-on-media);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__foot {
    position: absolute;
    right: 12px;
    bottom: 12px;
    left: 12px;
    z-index: 3;
  }

  &__caption {
    margin: 0 0 6px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 15px;
    font-weight: 600;
    line-height: 1.45;
    color: var(--hud-on-media);
    overflow-wrap: anywhere;
    transition: color 0.2s;
  }

  &__meta {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    margin: 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.05em;
    color: var(--hud-on-media-sub);
    white-space: nowrap;
  }

  &__nav {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 14px;
    border-top: 1px solid var(--hud-line);
    background-color: var(--hud-panel-2);
  }

  &__progress {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.1em;
    color: var(--hud-red);
    white-space: nowrap;
  }

  /* 分段刻度尺：每段是一张卡，当前段红色，读数离散可数 */
  &__rail {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 3px;
    height: 12px;
  }

  &__tick {
    flex: 1;
    height: 4px;
    background-color: var(--hud-line-2);

    &.is-active {
      background-color: var(--hud-red);
    }
  }

  &__hint {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.12em;
    color: var(--hud-sub);
    white-space: nowrap;

    @media (max-width: 639px) {
      display: none;
    }
  }
}

@keyframes random-card-in {
  from {
    opacity: 0;
    transform: translateY(12px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .random__card {
    animation: none;
  }

  .random__img,
  .random__edge {
    transition: none;
  }
}
</style>
