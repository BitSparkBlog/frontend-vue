<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { cateList, getArticlesByCate } from '@/data';
import { useConfigStore } from '@/stores/config';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import CardCard from '@/components/article/CardCard.vue';
import Pagination from '@/components/common/Pagination.vue';
import Empty from '@/components/common/Show.vue';

const route = useRoute();
const cateId = computed(() => String(route.params.id ?? ''));

/** 查找分类（含子分类） */
const cate = computed(() => {
  for (const item of cateList) {
    if (item.id === cateId.value) return item;
    const child = item.children?.find((c) => c.id === cateId.value);
    if (child) return child;
  }
  return undefined;
});

/** 当前是子分类时，定位父分类用于面包屑 */
const parentCate = computed(() =>
  cateList.find((item) => item.children?.some((c) => c.id === cateId.value))
);

const HERO_IMAGE = '/images/bg/xueshan1.png';

/* 文章分页：每页条数由后台「显示设置」统一控制 */
const config = useConfigStore();
const PAGE_SIZE = computed(() => Math.max(1, config.listPageSize || 8));
const page = ref(1);
const articles = computed(() => getArticlesByCate(cateId.value));
const pagedArticles = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE.value;
  return articles.value.slice(start, start + PAGE_SIZE.value);
});

const pad = (n: number) => String(n).padStart(2, '0');

useSection('site/cate');
</script>

<template>
  <div>
    <!-- Hero：与 TagsView 等页面统一走 PageHeroHeader -->
    <PageHeroHeader
      :title="cate?.name ?? '未知分类'"
      :subtitle="cate?.description"
      :image="HERO_IMAGE"
    >
      <template #extra>
        <p class="cate-hero__count">
          <span class="cate-hero__id">// CATE_{{ cateId.slice(0, 8).toUpperCase() }}</span>
          {{ articles.length }} ARTICLES LOADED
        </p>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--narrow">
        <!-- 子分类页：返回父分类 -->
        <RouterLink v-if="parentCate" :to="`/cate/${parentCate.id}`" class="cate-back">
          <span class="cate-back__arrow" aria-hidden="true">[&larr;]</span>
          {{ parentCate.name }}
        </RouterLink>

        <!-- 子分类导航 -->
        <div v-if="cate?.children?.length" class="cate-chips">
          <span class="cate-chips__label">
            <span class="cate-chips__square" aria-hidden="true" />
            SUB_CATEGORIES
          </span>
          <RouterLink
            v-for="(child, i) in cate.children"
            :key="child.id"
            :to="`/cate/${child.id}`"
            class="cate-chip"
          >
            <span class="cate-chip__no">{{ pad(i + 1) }}</span>
            <span class="cate-chip__name">{{ child.name }}</span>
            <span class="cate-chip__arrow" aria-hidden="true">&#8599;</span>
          </RouterLink>
        </div>

        <!-- 文章列表：复用首页同款 HUD 长条卡 -->
        <template v-if="pagedArticles.length">
          <div class="flex flex-col gap-3.5">
            <CardCard
              v-for="item in pagedArticles"
              :key="item.id"
              v-reveal
              :article="item"
            />
          </div>
          <Pagination :current="page" :total="articles.length" :page-size="PAGE_SIZE" @change="(p) => (page = p)" />
        </template>
        <Empty v-else text="该分类下暂无文章" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.cate-hero__count {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--hud-sub);
}

.cate-hero__id {
  color: var(--hud-red);
}

.cate-back {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 1rem;
  padding: 6px 10px;
  border: 1px solid var(--hud-line);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--hud-sub);
  transition: border-color 0.2s, color 0.2s;

  &__arrow {
    color: var(--hud-red);
  }

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    color: var(--hud-red);
  }
}

.cate-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 1.25rem;
  padding: 12px 14px;
  border: 1px solid var(--hud-line);
  background: var(--hud-panel);
  font-family: var(--hud-font);

  &__label {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-right: 4px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.14em;
    color: var(--hud-sub);
  }

  &__square {
    flex: none;
    width: 9px;
    height: 9px;
    background: var(--hud-red);
  }
}

.cate-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 9px;
  border: 1px solid var(--hud-line-2);
  font-size: 12px;
  line-height: 1;
  color: var(--hud-text);
  background-color: var(--hud-panel);
  transition: border-color 0.2s, color 0.2s, background-color 0.2s;

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__arrow {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-sub);
    transition: color 0.2s, translate 0.25s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    color: var(--hud-white);
    background-color: rgb(230 57 70 / 6%);

    .cate-chip__arrow {
      color: var(--hud-red);
      translate: 2px -2px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .cate-chip__arrow {
    transition: none;
  }
}
</style>
