<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, ref } from 'vue';
import { rssList } from '@/data';
import { getRelativeTimeLabel } from '@/utils/dayFormat';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import MasonryGrid from '@/components/common/MasonryGrid.vue';
import LoadMore from '@/components/common/LoadMore.vue';
import EmptyState from '@/components/common/EmptyState.vue';

const pad = (n: number) => String(n).padStart(2, '0');

const sources = ['全部', ...Array.from(new Set(rssList.map((r) => r.source || ''))).filter(Boolean)];
const activeSource = ref('全部');

const filtered = computed(() =>
  activeSource.value === '全部' ? rssList : rssList.filter((r) => r.source === activeSource.value)
);

/** 加载更多 */
const loaded = ref(12);
const visible = computed(() => filtered.value.slice(0, loaded.value));
const hasMore = computed(() => loaded.value < filtered.value.length);

function changeSource(s: string) {
  activeSource.value = s;
  loaded.value = 12;
}

useSection('site/fishpond');
</script>

<template>
  <div>
    <PageHeroHeader title="鱼塘" subtitle="把散落在各处的好文章都捞回自己的鱼塘">
      <template #extra>
        <span class="hero-readout">// FISH_POND [ {{ pad(rssList.length) }} FEEDS / {{ pad(sources.length - 1) }} SOURCES ]</span>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--wide">
        <!-- 来源过滤：HUD 索引带（红方块 + FILTER + 编号 tab） -->
        <div class="pond-tabs" role="tablist" aria-label="订阅源筛选">
          <span class="pond-tabs__square" aria-hidden="true" />
          <span class="pond-tabs__label">FILTER</span>
          <button
            v-for="(s, i) in sources"
            :key="s"
            class="pond-tab"
            :class="{ 'pond-tab--active': activeSource === s }"
            role="tab"
            :aria-selected="activeSource === s"
            @click="changeSource(s)"
          >
            <span class="pond-tab__no">{{ pad(i + 1) }}</span>
            <span class="pond-tab__name">{{ s }}</span>
            <span class="pond-tab__en">{{ s === '全部' ? 'ALL' : `SRC_${pad(i)}` }}</span>
          </button>
        </div>

        <EmptyState v-if="!filtered.length" text="暂无订阅文章" hint="在后台添加订阅源后抓取" />
        <MasonryGrid v-else :cols="{ xs: 1, sm: 2, md: 3, lg: 4, xl: 5 }" :gap="16">
          <article
            v-for="(item, index) in visible"
            :key="item.id"
            v-reveal="{ delay: (index % 10) * 50 }"
            class="fish-card hud-frame"
          >
            <div class="fish-card__bar">
              <span class="fish-card__id">// FEED_{{ pad(index + 1) }}</span>
              <span class="fish-card__no">[ {{ pad(index + 1) }} ]</span>
            </div>

            <div v-if="item.cover" class="fish-card__cover">
              <img :src="item.cover" :alt="item.title" loading="lazy" class="fish-card__img" />
            </div>

            <div class="fish-card__body">
              <h3 class="fish-card__title">{{ item.title }}</h3>
              <p class="fish-card__desc">{{ item.description }}</p>

              <div class="fish-card__foot">
                <img v-if="item.avatar" :src="item.avatar" alt="" class="fish-card__avatar" />
                <span class="fish-card__author">{{ item.author }}</span>
                <span class="fish-card__time">{{ getRelativeTimeLabel(item.createTime) }}</span>
              </div>
            </div>

            <a :href="item.link" target="_blank" rel="noopener noreferrer" class="fish-card__link">
              <span>阅读原文</span>
              <AppIcon name="arrow-up-right-from-square" size="12px" />
            </a>
          </article>
        </MasonryGrid>

        <div v-if="hasMore" class="pond-load">
          <LoadMore @click="loaded += 12" />
        </div>
        <div v-else class="pond-foot">
          <span class="pond-foot__line" aria-hidden="true" />
          <span class="pond-foot__text">// END_OF_FEED · {{ pad(visible.length) }} FEEDS LOADED</span>
          <span class="pond-foot__line" aria-hidden="true" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* Hero 终端读数 */
.hero-readout {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--hud-red);
}

/* 过滤带：红方块 + FILTER 标签 + 编号 tab */
.pond-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 26px;

  &__square {
    width: 10px;
    height: 10px;
    background: var(--hud-red);
  }

  &__label {
    margin-right: 4px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    color: var(--hud-sub);
  }
}

.pond-tab {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  padding: 7px 12px;
  border: 1px solid var(--hud-line);
  background: var(--hud-panel);
  font-family: var(--hud-font);
  font-size: 12.5px;
  color: var(--hud-sub);
  transition: border-color 0.2s ease, color 0.2s ease, background-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    color: var(--hud-red);
  }

  &--active {
    border-color: var(--hud-red);
    background: var(--hud-red);
    color: #fff;

    .pond-tab__no,
    .pond-tab__en {
      color: rgb(255 255 255 / 75%);
    }

    &:hover,
    &:focus-visible {
      color: #fff;
    }
  }

  &__no,
  &__en {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-red);
  }

  &__name {
    font-weight: 600;
  }
}

/* 卡片：hud-frame 网格底 + 四角角标；去 hover 位移/阴影/图片缩放 */
.fish-card {
  display: block;
  margin-bottom: 16px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
    background-color: var(--hud-panel-2);

    .fish-card__img {
      filter: brightness(0.82);
    }

    .fish-card__link {
      color: #fff;
      background: var(--hud-red);
    }
  }

  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    border-bottom: 1px solid var(--hud-line);
  }

  &__id,
  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.06em;
  }

  &__id {
    color: var(--hud-red);
  }

  &__no {
    color: var(--hud-sub);
  }

  &__cover {
    height: 140px;
    overflow: hidden;
    border-bottom: 1px solid var(--hud-line);
  }

  &__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: grayscale(0.15);
    transition: filter 0.2s ease;
  }

  &__body {
    padding: 14px;
  }

  &__title {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 14.5px;
    font-weight: 600;
    line-height: 1.5;
    color: var(--hud-white);
  }

  &__desc {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    margin-top: 7px;
    font-size: 12.5px;
    line-height: 1.7;
    color: var(--hud-sub);
  }

  &__foot {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--hud-line);
  }

  &__avatar {
    flex: none;
    width: 24px;
    height: 24px;
    object-fit: cover;
    border: 1px solid var(--hud-line);
  }

  &__author,
  &__time {
    font-size: 11px;
    color: var(--hud-sub);
  }

  &__author {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__time {
    flex: none;
    margin-left: auto;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10.5px;
  }

  &__link {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 9px 14px;
    border-top: 1px solid var(--hud-line);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.04em;
    color: var(--hud-red);
    transition: color 0.2s ease, background-color 0.2s ease;

    &:hover,
    &:focus-visible {
      outline: none;
    }
  }
}

/* 加载与尾条 */
.pond-load {
  display: flex;
  justify-content: center;
  margin-top: 26px;
}

.pond-foot {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 26px;

  &__line {
    flex: 1;
    height: 1px;
    background: var(--hud-line);
  }

  &__text {
    flex: none;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }
}

@media (max-width: 767px) {
  .pond-tab__en {
    display: none;
  }

  .fish-card__bar {
    padding: 7px 10px;
  }

  .fish-card__body {
    padding: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pond-tab,
  .fish-card,
  .fish-card__img,
  .fish-card__link {
    transition: none;
  }
}
</style>
