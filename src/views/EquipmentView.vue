<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, ref } from 'vue';
import { equipmentList } from '@/data';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import EmptyState from '@/components/common/EmptyState.vue';

const pad = (n: number) => String(n).padStart(2, '0');

const categories = ['全部', ...Array.from(new Set(equipmentList.map((e) => e.category ?? '其他')))];
const activeCate = ref('全部');

const filtered = computed(() =>
  activeCate.value === '全部' ? equipmentList : equipmentList.filter((e) => e.category === activeCate.value)
);

const totalPrice = computed(() => equipmentList.reduce((sum, e) => sum + e.price, 0));

useSection('site/equipment');
</script>

<template>
  <div>
    <PageHeroHeader title="装备库" subtitle="工欲善其事，必先利其器">
      <template #extra>
        <span class="hero-readout">// RIG_INDEX [ {{ pad(equipmentList.length) }} UNITS / ¥{{ totalPrice.toLocaleString() }} ]</span>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--wide">
        <!-- 分类：HUD 索引带 -->
        <div class="eq-tabs" role="tablist" aria-label="装备分类">
          <span class="eq-tabs__square" aria-hidden="true" />
          <span class="eq-tabs__label">FILTER</span>
          <button
            v-for="(c, i) in categories"
            :key="c"
            class="eq-tab"
            :class="{ 'eq-tab--active': activeCate === c }"
            role="tab"
            :aria-selected="activeCate === c"
            @click="activeCate = c"
          >
            <span class="eq-tab__no">{{ pad(i + 1) }}</span>
            <span class="eq-tab__name">{{ c }}</span>
            <span class="eq-tab__en">{{ c === '全部' ? 'ALL' : `CATE_${pad(i)}` }}</span>
          </button>
        </div>

        <!-- 装备网格 -->
        <EmptyState v-if="!filtered.length" text="暂无装备" hint="在后台添加装备后展示" />
        <div v-else class="eq-grid">
          <article
            v-for="(item, index) in filtered"
            :key="item.id"
            v-reveal="{ delay: (index % 4) * 70 }"
            class="eq-card hud-frame"
          >
            <div class="eq-card__bar">
              <span class="eq-card__id">// RIG_{{ pad(index + 1) }}</span>
              <span class="eq-card__no">[ {{ pad(index + 1) }} ]</span>
            </div>

            <div class="eq-card__media">
              <img :src="item.cover" :alt="item.name" loading="lazy" class="eq-card__img" />
              <span v-if="item.category" class="eq-card__cate">{{ item.category }}</span>
            </div>

            <div class="eq-card__body">
              <h3 class="eq-card__name">{{ item.name }}</h3>
              <p class="eq-card__desc">{{ item.description }}</p>

              <div class="eq-card__foot">
                <span class="eq-card__price">¥{{ item.price.toLocaleString() }}</span>
                <span class="eq-card__date">{{ item.buyTime }}</span>
              </div>
            </div>
          </article>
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
.eq-tabs {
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

.eq-tab {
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

    .eq-tab__no,
    .eq-tab__en {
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

/* 装备网格 */
.eq-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;

  @media (min-width: 640px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (min-width: 1024px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  @media (min-width: 1280px) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

/* 装备卡：hud-frame 网格底 + 四角角标；去位移/阴影/图片滤镜/毛玻璃 */
.eq-card {
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
    background-color: var(--hud-panel-2);

    .eq-card__img {
      filter: grayscale(0);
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

  &__media {
    position: relative;
    display: flex;
    height: 200px;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-bottom: 1px solid var(--hud-line);
    background: var(--hud-panel-2);
  }

  &__img {
    width: 82%;
    height: 82%;
    object-fit: contain;
    filter: grayscale(0.35);
    transition: filter 0.2s ease;
  }

  &__cate {
    position: absolute;
    top: 10px;
    left: 10px;
    padding: 3px 8px;
    border: 1px solid var(--hud-red);
    background: var(--hud-panel);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.06em;
    color: var(--hud-red);
  }

  &__body {
    padding: 14px;
  }

  &__name {
    display: -webkit-box;
    -webkit-line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 15px;
    font-weight: 700;
    color: var(--hud-white);
  }

  &__desc {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    margin-top: 6px;
    font-size: 12.5px;
    line-height: 1.65;
    color: var(--hud-sub);
  }

  &__foot {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--hud-line);
  }

  &__price {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 16px;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__date {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10.5px;
    color: var(--hud-sub);
  }
}

@media (max-width: 767px) {
  .eq-tab__en {
    display: none;
  }

  .eq-card__media {
    height: 180px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .eq-tab,
  .eq-card,
  .eq-card__img {
    transition: none;
  }
}
</style>
