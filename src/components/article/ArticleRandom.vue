<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Article } from '@/types';
import { articleList } from '@/data';
import EmptyState from '@/components/common/EmptyState.vue';

/**
 * ArticleRandom —— 随机推荐
 * 卡片分两区：上方取景窗只放图，下方读数条承载编号/分类/标题/元数据，
 * 文字不再与图片装饰重叠；方向键归入底部控制栏，不遮挡卡片内容。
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
const reads = (value?: number) => (value == null ? '---' : pad(value, 3));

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
              <span v-else class="random__placeholder">NO COVER // TEXT ONLY</span>
            </div>

            <div class="random__info">
              <div class="random__index">
                <span class="random__no">{{ pad(i + 1) }}</span>
                <span v-if="item.cateList?.[0]" class="random__cate">
                  {{ item.cateList[0].name }}
                </span>
              </div>
              <h4 class="random__caption">{{ item.title }}</h4>
              <p class="random__meta">
                <span>{{ reads(item.readCount) }} READS</span>
                <span>{{ shortDate(item.createTime) }}</span>
              </p>
            </div>
          </RouterLink>
        </div>
      </div>
    </div>

    <footer class="random__nav">
      <span class="random__progress">{{ pad(activeIndex + 1) }} / {{ pad(cards.length) }}</span>
      <div class="random__arrows">
        <button
          class="random__arrow"
          type="button"
          title="向左浏览"
          aria-label="向左浏览推荐文章"
          :disabled="!canPrev"
          @click="move(-1)"
        >
          <AppIcon name="arrow-left-s" :size="12" />
        </button>
        <button
          class="random__arrow"
          type="button"
          title="向右浏览"
          aria-label="向右浏览推荐文章"
          :disabled="!canNext"
          @click="move(1)"
        >
          <AppIcon name="arrow-right-s" :size="12" />
        </button>
      </div>
      <span class="random__rail" aria-hidden="true">
        <span
          v-for="i in cards.length"
          :key="i"
          class="random__tick"
          :class="{ 'is-active': i - 1 === activeIndex }"
        />
      </span>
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

    @media (max-width: 479px) {
      display: none;
    }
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
    padding: 12px 0;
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
    border: 1px solid var(--hud-line-2);
    background-color: var(--hud-panel-2);
    cursor: pointer;
    scroll-snap-align: start;
    animation: random-card-in 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;

    &:hover {
      border-color: var(--hud-red);

      .random__img {
        scale: 1.03;
      }

      .random__no {
        color: var(--hud-red);
      }
    }

    @media (max-width: 639px) {
      width: 236px;
    }
  }

  &__media {
    position: relative;
    width: 100%;
    height: 132px;
    overflow: hidden;
    background-color: var(--hud-media-fallback);
  }

  &__media--plain {
    display: grid;
    place-items: center;
    background-color: var(--hud-panel-2);
    background-image:
      linear-gradient(to right, var(--hud-line-2) 1px, transparent 1px),
      linear-gradient(to bottom, var(--hud-line-2) 1px, transparent 1px);
    background-size: 24px 24px;
  }

  &__img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: scale 0.5s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &__placeholder {
    padding: 5px 8px;
    border: 1px solid var(--hud-line-2);
    background-color: var(--hud-panel);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.16em;
    color: var(--hud-sub);
  }

  &__info {
    padding: 10px 12px 12px;
    border-top: 1px solid var(--hud-line-2);
  }

  &__index {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 14px;
    margin-bottom: 6px;
  }

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
    line-height: 1;
    color: var(--hud-red);
  }

  &__cate {
    overflow: hidden;
    padding-left: 8px;
    border-left: 1px solid var(--hud-line-2);
    font-size: 10px;
    letter-spacing: 0.06em;
    line-height: 1;
    color: var(--hud-sub);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__caption {
    display: -webkit-box;
    margin: 0 0 8px;
    overflow: hidden;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.45;
    color: var(--hud-white);
    overflow-wrap: anywhere;
  }

  &__meta {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    margin: 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.05em;
    color: var(--hud-sub);
    white-space: nowrap;
  }

  &__nav {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 14px;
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

  &__arrows {
    display: inline-flex;
    flex: none;
  }

  &__arrow {
    display: grid;
    place-items: center;
    width: 26px;
    height: 22px;
    border: 1px solid var(--hud-line-2);
    background: transparent;
    color: var(--hud-sub);
    cursor: pointer;

    & + & {
      border-left: 0;
    }

    &:hover:not(:disabled) {
      color: var(--hud-red);
    }

    &:focus-visible {
      outline: 1px solid var(--hud-red);
      outline-offset: 1px;
    }

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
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

  .random__img {
    transition: none;
  }
}
</style>
