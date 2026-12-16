<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import type { Article } from '@/types';
import { fetchArticleRandom } from '@/api/site';
import EmptyState from '@/components/common/EmptyState.vue';

/**
 * ArticleRandom —— 随机推荐
 * 与评论区同级的裸标题 + 横向卡片流；无面板底色、无卡片容器、无控制栏。
 */
const props = defineProps<{ currentId?: string }>();

const PAGE_SIZE = 8;
const GAP = 14;

const scroller = ref<HTMLElement | null>(null);
const cards = ref<Article[]>([]);
const batchKey = ref(0);

const dragging = ref(false);
let dragStartX = 0;
let dragStartScroll = 0;
let dragMoved = false;

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0 || !scroller.value) return;
  dragging.value = true;
  dragMoved = false;
  dragStartX = event.clientX;
  dragStartScroll = scroller.value.scrollLeft;
}

function onPointerMove(event: PointerEvent) {
  if (!dragging.value || !scroller.value) return;
  const delta = event.clientX - dragStartX;
  // 仅在确认拖动后捕获，避免纯点击时 click 被重定向到滚动容器导致无法跳转
  if (Math.abs(delta) > 4 && !dragMoved) {
    dragMoved = true;
    scroller.value.setPointerCapture(event.pointerId);
  }
  scroller.value.scrollLeft = dragStartScroll - delta;
}

function onPointerUp(event: PointerEvent) {
  if (!dragging.value) return;
  dragging.value = false;
  if (scroller.value?.hasPointerCapture(event.pointerId)) {
    scroller.value.releasePointerCapture(event.pointerId);
  }
}

/* 拖拽结束会触发 click，拖动过则吞掉，避免误跳文章 */
function onClickCapture(event: MouseEvent) {
  if (!dragMoved) return;
  event.preventDefault();
  event.stopPropagation();
  dragMoved = false;
}

const pad = (value: number, len = 2) => String(value).padStart(len, '0');
const shortDate = (value?: string) => value?.slice(0, 10) || 'NO DATE';
const reads = (value?: number) => (value == null ? '---' : pad(value, 3));

let requestId = 0;
async function shuffle() {
  const current = ++requestId;
  try {
    const result = await fetchArticleRandom(PAGE_SIZE, String(props.currentId ?? ''));
    if (current !== requestId) return;
    cards.value = result.articleRandomList;
    batchKey.value += 1;
    nextTick(() => {
      if (scroller.value) scroller.value.scrollLeft = 0;
    });
  } catch {
    if (current !== requestId) return;
    cards.value = [];
  }
}

/* 进入文章页或切换文章时重新取一批，随机逻辑完全在服务端 */
watch(() => props.currentId, () => void shuffle(), { immediate: true });

function move(direction: -1 | 1) {
  const element = scroller.value;
  const card = element?.querySelector<HTMLElement>('.random__card');
  if (!element || !card) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element.scrollBy({
    left: direction * (card.offsetWidth + GAP),
    behavior: reduceMotion ? 'auto' : 'smooth',
  });
}
</script>

<template>
  <section v-if="cards.length" class="random" aria-labelledby="random-heading">
    <h3 id="random-heading" class="random__title">
      <span class="random__title-square" aria-hidden="true" />
      随机推荐
      <span class="random__title-en">// RANDOM_ACCESS</span>
      <button
        class="random__shuffle"
        type="button"
        title="换一批推荐"
        aria-label="换一批随机推荐"
        @click="shuffle"
      >
        <AppIcon name="ri-shuffle-line" :size="13" />
      </button>
    </h3>

    <div
      ref="scroller"
      class="random__scroller hide_sliding"
      :class="{ 'is-dragging': dragging }"
      role="region"
      aria-label="随机推荐文章"
      tabindex="0"
      @keydown.left.prevent="move(-1)"
      @keydown.right.prevent="move(1)"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @click.capture="onClickCapture"
      @dragstart.prevent
    >
      <RouterLink
        v-for="(item, i) in cards"
        :key="`${batchKey}-${item.id}`"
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
  </section>

  <EmptyState v-else compact text="暂无可推荐文章" hint="发布更多文章后自动随机抽取" />
</template>

<style scoped lang="scss">
.random {
  margin-top: 2.5rem;

  &__title {
    display: flex;
    align-items: center;
    gap: 9px;
    margin: 0 0 1rem;
    font-family: var(--hud-font);
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: var(--hud-white);
  }

  &__title-square {
    flex: none;
    width: 10px;
    height: 10px;
    background: var(--hud-red);
  }

  &__title-en {
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.14em;
    color: var(--hud-sub);

    @media (max-width: 479px) {
      display: none;
    }
  }

  &__shuffle {
    display: grid;
    flex: none;
    place-items: center;
    width: 22px;
    height: 22px;
    margin-left: auto;
    border: 1px solid transparent;
    background: transparent;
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
  }

  &__scroller {
    display: flex;
    gap: 14px;
    overflow-x: auto;
    overscroll-behavior-inline: contain;
    scroll-padding-inline: 14px;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
    cursor: grab;

    &.is-dragging {
      cursor: grabbing;
      user-select: none;
      scroll-snap-type: none;

      .random__card {
        cursor: grabbing;
      }
    }

    &:focus-visible {
      outline: 1px solid var(--hud-red);
      outline-offset: 4px;
    }
  }

  &__card {
    flex: none;
    display: block;
    width: 265px;
    cursor: pointer;
    scroll-snap-align: start;
    animation: random-card-in 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;

    &:hover {
      .random__img {
        scale: 1.03;
      }

      .random__caption {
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
    height: 145px;
    overflow: hidden;
    background-color: var(--hud-media-fallback);
  }

  &__media--plain {
    display: grid;
    place-items: center;
    background-color: var(--hud-panel);
    background-image:
      linear-gradient(to right, var(--hud-line) 1px, transparent 1px),
      linear-gradient(to bottom, var(--hud-line) 1px, transparent 1px);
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
    padding-top: 10px;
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
    border-left: 1px solid var(--hud-line);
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
