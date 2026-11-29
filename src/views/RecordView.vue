<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { recordList, webConfig } from '@/data';
import { getRelativeTimeLabel, dayFormat } from '@/utils/dayFormat';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import DotsLoader from '@/components/common/DotsLoader.vue';
import EmptyState from '@/components/common/EmptyState.vue';

const pad = (n: number) => String(n).padStart(2, '0');

/** 无限滚动 */
const BATCH = 4;
const loaded = ref(BATCH);
const list = computed(() => recordList.slice(0, loaded.value));
const hasMore = computed(() => loaded.value < recordList.length);
const sentinel = ref<HTMLElement | null>(null);
let observer: IntersectionObserver | null = null;

function loadMore() {
  loaded.value = Math.min(loaded.value + BATCH, recordList.length);
}

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && hasMore.value) loadMore();
    },
    { rootMargin: '480px' }
  );
  if (sentinel.value) observer.observe(sentinel.value);
});
onBeforeUnmount(() => observer?.disconnect());

/* ---------------- 卡片交互 ---------------- */
const likedIds = ref<string[]>(JSON.parse(localStorage.getItem('record_likes') || '[]'));
const commentOpen = ref<string[]>([]);
/** 粒子只在被点的那张卡片上渲染，颜色统一主题红 */
const particles = ref<{ key: number; recordId: string; x: number; y: number }[]>([]);
let particleKey = 0;
let clickTimer: ReturnType<typeof setTimeout> | null = null;

function isLiked(id: string) {
  return likedIds.value.includes(id);
}

function toggleLike(id: string, e: MouseEvent) {
  if (isLiked(id)) {
    likedIds.value = likedIds.value.filter((i) => i !== id);
  } else {
    likedIds.value = [...likedIds.value, id];
    spawn(id, e);
  }
  localStorage.setItem('record_likes', JSON.stringify(likedIds.value));
}

function spawn(recordId: string, e: MouseEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
  for (let i = 0; i < 7; i++) {
    const key = ++particleKey;
    particles.value.push({
      key,
      recordId,
      x: e.clientX - rect.left + (Math.random() - 0.5) * 48,
      y: e.clientY - rect.top + (Math.random() - 0.5) * 18,
    });
    setTimeout(() => (particles.value = particles.value.filter((p) => p.key !== key)), 750);
  }
}

/** 双击点赞 */
function onDoubleClick(id: string, e: MouseEvent) {
  if (!isLiked(id)) toggleLike(id, e);
}

/** 单击折叠评论（避开双击） */
function onCardClick(id: string) {
  if (clickTimer) return;
  clickTimer = setTimeout(() => {
    clickTimer = null;
    toggleComment(id);
  }, 220);
}

function toggleComment(id: string) {
  if (commentOpen.value.includes(id)) commentOpen.value = commentOpen.value.filter((i) => i !== id);
  else commentOpen.value.push(id);
}

/** 图片布局：1/2/3/4/9 图 */
function imageGridClass(count: number) {
  if (count === 1) return 'record-images--1';
  if (count === 2) return 'record-images--2';
  if (count === 3) return 'record-images--3';
  if (count === 4) return 'record-images--4';
  return 'record-images--9';
}

useSection('site/record');
</script>

<template>
  <div>
    <PageHeroHeader title="闪念" subtitle="记录那些一闪而过的想法与瞬间">
      <template #extra>
        <p class="record-hero__count">
          <span class="record-hero__id">// FEED_LOG</span>
          [ {{ pad(recordList.length) }} ENTRIES ]
        </p>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content">
        <EmptyState v-if="!recordList.length" text="暂无闪念记录" hint="发布第一条闪念后展示" />
        <div v-else class="record-feed">
          <article
            v-for="(record, index) in list"
            :key="record.id"
            v-reveal="{ delay: (index % 6) * 50 }"
            class="record-entry"
          >
            <!-- 桌面时间轴：方点 + 硬边竖线 -->
            <div class="record-time" aria-hidden="true">
              <span class="record-time__dot" />
              <span class="record-time__date">{{ dayFormat(record.createTime, 'MM-DD') }}</span>
              <span class="record-time__year">{{ dayFormat(record.createTime, 'YYYY') }}</span>
              <span class="record-time__clock">{{ dayFormat(record.createTime, 'HH:mm') }}</span>
            </div>

            <div
              class="record-card hud-frame"
              @dblclick="onDoubleClick(record.id, $event)"
              @click.self="onCardClick(record.id)"
            >
              <header class="record-card__head">
                <span class="record-card__no">[ {{ pad(index + 1) }} ]</span>
                <span class="record-card__tag">// ENTRY_{{ pad(index + 1) }}</span>
                <span v-if="record.mood" class="record-card__mood" :title="`心情 ${record.mood}`">{{ record.mood }}</span>
              </header>

              <div class="record-card__meta">
                <img :src="webConfig.avatar" alt="" class="record-card__avatar" loading="lazy" />
                <span class="record-card__author">{{ webConfig.name }}</span>
                <span class="record-card__slash" aria-hidden="true">/</span>
                <span class="record-card__date">{{ getRelativeTimeLabel(record.createTime) }}</span>
                <span v-if="record.location" class="record-card__location">
                  <AppIcon name="location-dot" :size="12" />
                  {{ record.location }}
                </span>
              </div>

              <p class="record-card__content">{{ record.content }}</p>

              <div v-if="record.images?.length" class="record-images" :class="imageGridClass(record.images.length)">
                <div v-for="(img, i) in record.images" :key="i" class="record-images__item">
                  <img :src="img" alt="" loading="lazy" />
                </div>
              </div>

              <div class="record-card__actions">
                <button
                  class="record-action"
                  :class="{ 'is-active': isLiked(record.id) }"
                  :aria-pressed="isLiked(record.id)"
                  :aria-label="isLiked(record.id) ? '取消点赞' : '点赞'"
                  @click.stop="toggleLike(record.id, $event)"
                  @dblclick.stop
                >
                  <AppIcon :name="isLiked(record.id) ? 'ri-heart-fill' : 'ri-heart-line'" :size="14" />
                  <span>{{ (record.likeCount ?? 0) + (isLiked(record.id) ? 1 : 0) }}</span>
                  <span
                    v-for="p in particles.filter((p) => p.recordId === record.id)"
                    :key="p.key"
                    class="record-particle"
                    :style="{ left: `${p.x}px`, top: `${p.y}px` }"
                  />
                </button>

                <button
                  class="record-action"
                  :aria-expanded="commentOpen.includes(record.id)"
                  aria-label="查看评论"
                  @click.stop="toggleComment(record.id)"
                  @dblclick.stop
                >
                  <AppIcon name="comment-dots" :size="14" />
                  <span>{{ record.comments?.length ?? 0 }}</span>
                </button>

                <span class="record-card__hint">// DBL_CLICK · LIKE</span>
              </div>

              <Transition name="expand">
                <div v-if="commentOpen.includes(record.id)" class="record-comments">
                  <div v-for="c in record.comments" :key="c.id" class="record-comment">
                    <img :src="c.avatar" alt="" class="record-comment__avatar" loading="lazy" />
                    <div class="record-comment__body">
                      <p class="record-comment__meta">
                        <span class="record-comment__name">{{ c.nickname }}</span>
                        <span>{{ getRelativeTimeLabel(c.createTime) }}</span>
                      </p>
                      <p class="record-comment__text">{{ c.content }}</p>
                    </div>
                  </div>
                  <p v-if="!record.comments?.length" class="record-comments__empty">[ 暂无评论数据 ]</p>
                </div>
              </Transition>
            </div>
          </article>
        </div>

        <!-- 加载 / 尾条 -->
        <template v-if="recordList.length">
        <div ref="sentinel" class="record-sentinel" aria-hidden="true" />
        <p v-if="!hasMore" class="record-foot">
          <span class="record-foot__line" aria-hidden="true" />
          <span>// END_OF_FEED · {{ pad(recordList.length) }} ENTRIES LOADED</span>
          <span class="record-foot__line" aria-hidden="true" />
        </p>
        <div v-else class="record-loading">
          <DotsLoader text="// LOADING_MORE" />
        </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* Hero 读数：与 PageHeroHeader 同语言 */
.record-hero {
  &__count {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);
  }

  &__id {
    color: var(--hud-red);
  }
}

/* 时间轴：窄屏用 56px 紧凑列保留竖线与方点，桌面展开为 112px 三行读数 */
.record-feed {
  display: flex;
  flex-direction: column;
  gap: 26px;
}

.record-entry {
  display: grid;
  grid-template-columns: 45px minmax(0, 1fr);
  gap: 20px;

  @media (min-width: 768px) {
    grid-template-columns: 112px minmax(0, 1fr);
    gap: 24px;
  }
}

.record-time {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  padding-top: 15px;
  font-family: 'SFMono-Regular', Consolas, monospace;

  &::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    right: -7px;
    width: 1px;
    background: var(--hud-line);
  }

  &__dot {
    position: absolute;
    z-index: 1;
    top: 20px;
    right: -11px;
    width: 9px;
    height: 9px;
    border: 1px solid var(--hud-red);
    background: var(--hud-panel);
  }

  &__date {
    font-size: 11px;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__year {
    display: none;
    margin-top: 3px;
    font-size: 10px;
    color: var(--hud-sub);
  }

  &__clock {
    margin-top: 3px;
    font-size: 9px;
    color: var(--hud-sub);
  }

  @media (min-width: 768px) {
    &::after {
      right: -13px;
    }

    &__dot {
      right: -17px;
    }

    &__date {
      font-size: 13px;
    }

    &__year {
      display: block;
    }

    &__clock {
      font-size: 10px;
    }
  }
}

/* 卡片：HUD 面板 + 四角角标 + 网格底，无阴影 */
.record-card {
  position: relative;
  padding: 18px 20px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  color: var(--hud-text);
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
    background-color: rgb(230 57 70 / 3%);
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--hud-line);
  }

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__tag {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);
  }

  &__mood {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    margin-left: auto;
    border: 1px solid var(--hud-line-2);
    font-size: 15px;
    line-height: 1;
    filter: grayscale(1);
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    color: var(--hud-sub);
  }

  &__avatar {
    flex: none;
    width: 26px;
    height: 26px;
    border: 1px solid var(--hud-line);
    object-fit: cover;
  }

  &__author {
    font-weight: 600;
    color: var(--hud-white);
  }

  &__slash {
    color: var(--hud-line-2);
  }

  &__location {
    display: inline-flex;
    align-items: center;
    gap: 3px;
  }

  &__content {
    margin: 12px 0 0;
    font-size: 14.5px;
    line-height: 1.8;
    color: var(--hud-text);
    white-space: pre-wrap;
    word-break: break-word;
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--hud-line);
  }

  &__hint {
    margin-left: auto;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);

    @media (max-width: 767px) {
      display: none;
    }
  }
}

/* 点赞 / 评论：硬边方块按钮 */
.record-action {
  position: relative;
  display: inline-flex;
  min-height: 30px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 5px 10px;
  border: 1px solid var(--hud-line-2);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  color: var(--hud-sub);
  transition: border-color 0.2s ease, color 0.2s ease, background-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    color: var(--hud-red);
  }

  &.is-active {
    border-color: var(--hud-red);
    color: #fff;
    background: var(--hud-red);
  }
}

/* 点赞粒子：主题红方块，按 recordId 只显示在被点卡片 */
.record-particle {
  position: absolute;
  width: 6px;
  height: 6px;
  background: var(--hud-red);
  pointer-events: none;
  animation: recordParticle 0.75s ease-out forwards;
}

@keyframes recordParticle {
  to {
    transform: translateY(-38px) scale(0.3);
    opacity: 0;
  }
}

/* 图片网格：1/2/3/4/9 图，方角 + 1px 硬边 */
.record-images {
  display: grid;
  gap: 8px;
  margin-top: 12px;

  &__item {
    overflow: hidden;
    aspect-ratio: 1;
    border: 1px solid var(--hud-line);

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &--1 {
    max-width: 420px;

    .record-images__item {
      aspect-ratio: 16 / 9;
    }
  }

  &--2,
  &--4 {
    max-width: 440px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  &--3,
  &--9 {
    max-width: 520px;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

/* 评论区：统一面板底，去掉硬编码白底 */
.record-comments {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--hud-line);
}

.record-comment {
  display: flex;
  gap: 8px;

  &__avatar {
    flex: none;
    width: 26px;
    height: 26px;
    border: 1px solid var(--hud-line);
    object-fit: cover;
  }

  &__body {
    min-width: 0;
    flex: 1;
    padding: 8px 10px;
    border: 1px solid var(--hud-line);
    background: var(--hud-panel-2);
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 8px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
  }

  &__name {
    font-family: var(--hud-font);
    font-weight: 600;
    color: var(--hud-text);
  }

  &__text {
    margin-top: 4px;
    font-size: 13px;
    line-height: 1.6;
    color: var(--hud-text);
    word-break: break-word;
  }
}

.record-comments__empty {
  padding: 6px 0;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  text-align: center;
  color: var(--hud-sub);
}

/* 加载 / 尾条 */
.record-sentinel {
  height: 48px;
}

.record-loading {
  display: flex;
  justify-content: center;
  padding: 20px 0 40px;
}

.record-foot {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 24px 0 48px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--hud-sub);
  white-space: nowrap;

  &__line {
    flex: 1;
    height: 1px;
    background: var(--hud-line);
  }
}

/* 评论展开：只动 opacity / max-height */
.expand-enter-active,
.expand-leave-active {
  overflow: hidden;
  transition: opacity 0.2s ease, max-height 0.25s ease;
}
.expand-enter-from,
.expand-leave-to {
  max-height: 0;
  opacity: 0;
}
.expand-enter-to,
.expand-leave-from {
  max-height: 800px;
}

@media (max-width: 767px) {
  .record-card {
    padding: 14px 16px;
  }

  .record-card__tag {
    font-size: 9px;
  }

  .record-action {
    min-height: 36px;
    padding: 7px 12px;
  }

  .record-foot {
    font-size: 9px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .record-card,
  .record-action,
  .expand-enter-active,
  .expand-leave-active {
    transition: none;
  }

  .record-particle {
    animation: none;
  }
}
</style>
