<script setup lang="ts">
import { computed, ref } from 'vue';
import { equipmentList } from '@/mock';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import FaIcon from '@/components/common/FaIcon.vue';

const categories = ['全部', ...Array.from(new Set(equipmentList.map((e) => e.category ?? '其他')))];
const activeCate = ref('全部');

const filtered = computed(() =>
  activeCate.value === '全部' ? equipmentList : equipmentList.filter((e) => e.category === activeCate.value)
);

const totalPrice = computed(() => equipmentList.reduce((sum, e) => sum + e.price, 0));
</script>

<template>
  <div>
    <PageHeroHeader title="装备库" subtitle="工欲善其事，必先利其器">
      <template #extra>
        <p class="text-xs text-[var(--hud-sub)]">
          共 {{ equipmentList.length }} 件 · 累计投入 ¥{{ totalPrice.toLocaleString() }}
        </p>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--wide">
        <!-- 分类 -->
        <div class="mb-8 flex flex-wrap justify-center gap-2">
          <button
            v-for="c in categories"
            :key="c"
            class="eq-chip"
            :class="{ 'eq-chip--active': activeCate === c }"
            @click="activeCate = c"
          >
            {{ c }}
          </button>
        </div>

        <!-- 网格 -->
        <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <article
            v-for="(item, index) in filtered"
            :key="item.id"
            v-reveal="{ delay: (index % 4) * 70 }"
            class="eq-card"
          >
            <div class="eq-card__media" :style="{ backgroundColor: item.color || '#e5e7eb' }">
              <img :src="item.cover" :alt="item.name" loading="lazy" class="eq-card__img" />
              <span v-if="item.category" class="eq-card__cate">{{ item.category }}</span>
            </div>

            <div class="p-4">
              <h3 class="eq-card__name">{{ item.name }}</h3>
              <p class="eq-card__desc">{{ item.description }}</p>

              <div class="mt-3 flex items-center justify-between">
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
.eq-chip {
  padding: 6px 16px;
  border-radius: 0;
  font-size: 12.5px;
  color: var(--hud-sub);
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  transition: all 0.25s;

  &:hover {
    border-color: var(--hud-red);
    color: var(--hud-red);
  }

  &--active {
    color: #fff;
    background-color: var(--hud-red);
    border-color: var(--hud-red);
  }

  .dark & {
    color: var(--hud-sub);
    background-color: var(--hud-panel);
    border-color: var(--hud-line);

    &--active {
      color: #fff;
    }
  }
}

.eq-card {
  overflow: hidden;
  border-radius: 0;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  transition: all 0.3s cubic-bezier(0.22, 1, 0.36, 1);

  &:hover {
    transform: translateY(-6px);
    box-shadow: 0 20px 36px -20px rgb(0 0 0 / 35%);

    .eq-card__img {
      transform: scale(1.1) translateY(-4px);
    }
  }

  .dark & {
    border-color: var(--hud-line);
    background-color: var(--hud-panel);
  }

  &__media {
    position: relative;
    height: 224px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  &__img {
    width: 82%;
    height: 82%;
    object-fit: contain;
    filter: drop-shadow(0 12px 18px rgb(0 0 0 / 28%));
    transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &__cate {
    position: absolute;
    left: 10px;
    top: 10px;
    padding: 3px 10px;
    border-radius: 0;
    font-size: 11px;
    color: #fff;
    background-color: rgb(0 0 0 / 32%);
    backdrop-filter: blur(4px);
  }

  &__name {
    font-size: 15px;
    font-weight: 700;
    color: var(--hud-white);

    display: -webkit-box;
    -webkit-line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;

    .dark & {
      color: #f1f3f5;
    }
  }

  &__desc {
    margin-top: 6px;
    font-size: 12.5px;
    line-height: 1.65;
    color: var(--hud-sub);

    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__price {
    font-size: 17px;
    font-weight: 800;
    color: #f25e62;
  }

  &__date {
    font-size: 11.5px;
    color: var(--hud-sub);
  }
}
</style>
