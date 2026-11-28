<script setup lang="ts">
import { computed, ref } from 'vue';
import { footprintList } from '@/mock';
import { dayFormat } from '@/utils/dayFormat';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import MasonryGrid from '@/components/common/MasonryGrid.vue';

const pad = (n: number) => String(n).padStart(2, '0');

/* ---------------- 坐标示意（按经纬度归一化，非地理地图） ---------------- */
const BOUNDS = { minLon: 73, maxLon: 135, minLat: 18, maxLat: 54 };
const nodes = computed(() =>
  footprintList.map((f, i) => ({
    id: f.id,
    no: pad(i + 1),
    title: f.title,
    address: f.address,
    x: ((f.longitude - BOUNDS.minLon) / (BOUNDS.maxLon - BOUNDS.minLon)) * 100,
    y: 100 - ((f.latitude - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100,
  }))
);

const hoverId = ref<number | null>(null);

/* ---------------- 详情 ---------------- */
const active = ref<typeof footprintList[number] | null>(null);
const previewSrc = ref('');
</script>

<template>
  <div>
    <PageHeroHeader title="足迹" subtitle="去过的地方，都是故事">
      <template #extra>
        <p class="fp-hero__count">
          <span class="fp-hero__id">// TRACK_LOG</span>
          [ {{ pad(footprintList.length) }} SITES ]
        </p>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--wide">
        <!-- 坐标示意图：HUD 雷达板，非地理地图 -->
        <section class="board hud-frame">
          <header class="board__bar">
            <span class="board__id">// TRACK_GRID</span>
            <span class="board__count">[ {{ pad(nodes.length) }} NODES ]</span>
          </header>

          <div class="board__canvas">
            <span class="board__axis board__axis--top">{{ BOUNDS.minLon }}°E — {{ BOUNDS.maxLon }}°E</span>
            <span class="board__axis board__axis--left">{{ BOUNDS.maxLat }}°N — {{ BOUNDS.minLat }}°N</span>
            <span class="board__note">坐标示意图 · 非地理地图</span>

            <svg class="board__svg" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
              <line
                v-for="(n, i) in nodes"
                :key="'l' + n.id"
                :x1="n.x"
                :y1="n.y * 0.6"
                :x2="nodes[(i + 1) % nodes.length].x"
                :y2="nodes[(i + 1) % nodes.length].y * 0.6"
                stroke="var(--hud-red)"
                stroke-width="0.16"
                stroke-dasharray="1 1"
                opacity="0.35"
              />
            </svg>

            <button
              v-for="n in nodes"
              :key="n.id"
              class="board__node"
              :class="{ 'is-hover': hoverId === n.id }"
              :style="{ left: `${n.x}%`, top: `${n.y * 0.6 + 12}%` }"
              :aria-label="n.address"
              @mouseenter="hoverId = n.id"
              @mouseleave="hoverId = null"
              @focus="hoverId = n.id"
              @blur="hoverId = null"
              @click="active = footprintList.find((f) => f.id === n.id) ?? null"
            >
              <span class="board__dot" />
              <span class="board__label"><span class="board__no">[ {{ n.no }} ]</span> {{ n.address }}</span>
            </button>
          </div>
        </section>

        <!-- 旅行记录 -->
        <div class="section-head">
          <span class="section-head__square" aria-hidden="true" />
          <h2 class="section-head__title">旅行记录</h2>
          <span class="section-head__en">// TRACK_LOG</span>
          <span class="section-head__count">[ {{ pad(footprintList.length) }} ITEMS ]</span>
        </div>

        <MasonryGrid :cols="{ xs: 1, sm: 2, md: 3 }" :gap="18">
          <button
            v-for="(item, index) in footprintList"
            :key="item.id"
            v-reveal="{ delay: (index % 6) * 50 }"
            class="fp-card hud-frame"
            @click="active = item"
          >
            <header class="fp-card__head">
              <span class="fp-card__no">[ {{ pad(index + 1) }} ]</span>
              <span class="fp-card__tag">// FP_{{ pad(index + 1) }}</span>
              <span class="fp-card__date">{{ dayFormat(item.createTime, 'YYYY.MM') }}</span>
            </header>

            <div class="fp-card__img-wrap">
              <img :src="item.cover" :alt="item.title" loading="lazy" class="fp-card__img" />
            </div>

            <div class="fp-card__body">
              <p class="fp-card__title">{{ item.title }}</p>
              <p class="fp-card__addr"><AppIcon name="location-dot" :size="12" /> {{ item.address }}</p>
              <p class="fp-card__desc">{{ item.description }}</p>
            </div>
          </button>
        </MasonryGrid>
      </div>
    </div>

    <!-- 详情弹窗：HUD 终端窗口 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="active" class="detail-modal" @click.self="active = null">
          <div class="detail-modal__panel" role="dialog" aria-modal="true" :aria-label="active.title">
            <header class="detail-modal__bar">
              <span class="detail-modal__id">// TRACK_DETAIL</span>
              <button class="detail-modal__close" aria-label="关闭" @click="active = null">
                <AppIcon name="xmark" :size="14" />
              </button>
            </header>

            <div class="detail-modal__content">
              <img :src="active.cover" :alt="active.title" class="detail-modal__cover" />
              <h3 class="detail-modal__title">{{ active.title }}</h3>
              <p class="detail-modal__meta">
                <AppIcon name="location-dot" :size="12" />
                {{ active.address }} · {{ dayFormat(active.createTime) }}
              </p>
              <p class="detail-modal__desc">{{ active.description }}</p>

              <div v-if="active.images?.length" class="detail-modal__gallery">
                <button
                  v-for="(img, i) in active.images"
                  :key="i"
                  class="detail-modal__thumb"
                  :aria-label="`查看图片 ${i + 1}`"
                  @click="previewSrc = img"
                >
                  <img :src="img" alt="" loading="lazy" />
                  <span class="detail-modal__thumb-no">[ {{ pad(i + 1) }} ]</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <Transition name="fade">
        <div v-if="previewSrc" class="preview-modal" @click.self="previewSrc = ''">
          <div class="preview-modal__panel" role="dialog" aria-modal="true" aria-label="图片预览">
            <header class="preview-modal__bar">
              <span class="preview-modal__id">// IMAGE_PREVIEW</span>
              <button class="preview-modal__close" aria-label="关闭" @click="previewSrc = ''">
                <AppIcon name="xmark" :size="14" />
              </button>
            </header>
            <img :src="previewSrc" alt="" class="preview-modal__img" />
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
/* Hero 读数 */
.fp-hero {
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

/* 坐标示意板 */
.board {
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);

  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 1px solid var(--hud-line);
  }

  &__id,
  &__count {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);
  }

  &__id {
    color: var(--hud-red);
  }

  &__canvas {
    position: relative;
    height: 340px;

    @media (max-width: 767px) {
      height: 280px;
    }
  }

  &__svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  &__axis {
    position: absolute;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);

    &--top {
      top: 8px;
      left: 12px;
    }

    &--left {
      top: 30px;
      left: 12px;
    }
  }

  &__note {
    position: absolute;
    right: 12px;
    top: 8px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.06em;
    color: var(--hud-sub);
  }

  &__node {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    transform: translate(-50%, -50%);
  }

  &__dot {
    width: 9px;
    height: 9px;
    border: 1px solid var(--hud-red);
    background: var(--hud-panel);
    transition: background-color 0.2s ease;
  }

  &__label {
    padding: 2px 5px;
    border: 1px solid transparent;
    font-size: 10px;
    white-space: nowrap;
    color: var(--hud-sub);
    transition: color 0.2s ease, border-color 0.2s ease;
  }

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-red);
  }

  &__node.is-hover,
  &__node:focus-visible {
    outline: none;

    .board__dot {
      background: var(--hud-red);
    }

    .board__label {
      border-color: var(--hud-line-2);
      color: var(--hud-white);
    }
  }
}

/* 区块标题 */
.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin: 1.75rem 0 1.25rem;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--hud-line);

  &__square {
    flex: none;
    width: 9px;
    height: 9px;
    background: var(--hud-red);
  }

  &__title {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: var(--hud-white);
  }

  &__en,
  &__count {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);
  }

  &__count {
    margin-left: auto;
    color: var(--hud-red);
  }
}

/* 旅行记录卡 */
.fp-card {
  display: block;
  width: 100%;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  color: var(--hud-text);
  text-align: left;
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    background-color: rgb(230 57 70 / 4%);
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--hud-line);
    font-family: 'SFMono-Regular', Consolas, monospace;
  }

  &__no {
    font-size: 10px;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__tag,
  &__date {
    font-size: 9px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }

  &__date {
    margin-left: auto;
  }

  &__img-wrap {
    height: 170px;
    overflow: hidden;
    border-bottom: 1px solid var(--hud-line);
  }

  &__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &__body {
    padding: 14px 14px 16px;
  }

  &__title {
    font-size: 14px;
    font-weight: 700;
    color: var(--hud-white);
  }

  &__addr {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 6px;
    font-size: 11px;
    color: var(--hud-red);
  }

  &__desc {
    display: -webkit-box;
    overflow: hidden;
    margin-top: 8px;
    font-size: 12.5px;
    line-height: 1.7;
    color: var(--hud-sub);
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
  }
}

/* 详情 / 预览：HUD 终端窗口 */
.detail-modal,
.preview-modal {
  position: fixed;
  z-index: 500;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgb(0 0 0 / 65%);
}

.preview-modal {
  z-index: 600;
}

.detail-modal__panel,
.preview-modal__panel {
  width: 100%;
  max-width: 680px;
  max-height: 88vh;
  overflow-y: auto;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-panel);
  font-family: var(--hud-font);
}

.preview-modal__panel {
  max-width: 92vw;
}

.detail-modal__bar,
.preview-modal__bar {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-bottom: 1px solid var(--hud-line);
  background: var(--hud-panel);
}

.detail-modal__id,
.preview-modal__id {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--hud-red);
}

.detail-modal__close,
.preview-modal__close {
  display: inline-flex;
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--hud-line-2);
  color: var(--hud-sub);
  transition: border-color 0.2s ease, color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    color: var(--hud-red);
  }
}

.detail-modal__content {
  padding: 18px;
}

.detail-modal__cover {
  display: block;
  width: 100%;
  max-height: 300px;
  border: 1px solid var(--hud-line);
  object-fit: cover;
}

.detail-modal__title {
  margin: 16px 0 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--hud-white);
}

.detail-modal__meta {
  display: flex;
  align-items: center;
  gap: 5px;
  margin: 6px 0 0;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  color: var(--hud-sub);
}

.detail-modal__desc {
  margin: 14px 0 0;
  padding-top: 14px;
  border-top: 1px solid var(--hud-line);
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--hud-text);
}

.detail-modal__gallery {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 16px;
}

.detail-modal__thumb {
  position: relative;
  overflow: hidden;
  aspect-ratio: 16 / 9;
  border: 1px solid var(--hud-line);
  transition: border-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.detail-modal__thumb-no {
  position: absolute;
  right: 6px;
  bottom: 6px;
  padding: 2px 5px;
  background: var(--hud-panel);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  color: var(--hud-red);
}

.preview-modal__img {
  display: block;
  max-width: 100%;
  max-height: 78vh;
  margin: 0 auto;
  padding: 16px;
  object-fit: contain;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 767px) {
  .board__note {
    display: none;
  }

  .detail-modal__gallery {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .board__dot,
  .board__label,
  .fp-card,
  .detail-modal__thumb,
  .detail-modal__close,
  .preview-modal__close,
  .fade-enter-active,
  .fade-leave-active {
    transition: none;
  }
}
</style>
