<script setup lang="ts">
import { useSections } from '@/composables/useSection';
import { computed, ref } from 'vue';
import { tagList, articleList } from '@/data';
import { getArticlesByTag } from '@/data';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import LoadMore from '@/components/common/LoadMore.vue';
/** 标签墙数据（含文章数） */
const tags = computed(() =>
  tagList.map((t) => ({ ...t, count: getArticlesByTag(t.id).length || t.articleCount || 0 }))
);

/** 分批加载：每次 30 个 */
const PAGE = 30;
const loaded = ref(Math.min(PAGE, tags.value.length));
const visibleTags = computed(() => tags.value.slice(0, loaded.value));
const hasMore = computed(() => loaded.value < tags.value.length);
function loadMore() {
  loaded.value = Math.min(loaded.value + PAGE, tags.value.length);
}

const totalArticles = articleList.length;
const pad = (n: number) => String(n).padStart(2, '0');

useSections(['site/tagList', 'site/articleList']);
</script>

<template>
  <div>
    <PageHeroHeader title="标签墙" subtitle="所有标签一览，点击查看相关文章">
      <template #extra>
        <p class="tags-hero__count">
          <span class="tags-hero__id">// TAGS_WALL</span>
          {{ tags.length }} TAGS / {{ totalArticles }} ARTICLES
        </p>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--narrow">
        <section v-if="tags.length" class="tags-wall hud-frame">
          <header class="tags-wall__head">
            <span class="tags-wall__square" aria-hidden="true" />
            <h2 class="tags-wall__title">标签索引</h2>
            <span class="tags-wall__en">// TAGS</span>
            <span class="tags-wall__count">[ {{ pad(tags.length) }} ]</span>
          </header>

          <div class="tags-wall__grid">
            <RouterLink
              v-for="(tag, index) in visibleTags"
              :key="tag.id"
              :to="`/tag/${tag.id}`"
              v-reveal="{ delay: (index % 12) * 30 }"
              class="tag-chip"
            >
              <span class="tag-chip__no">{{ pad(index + 1) }}</span>
              <span class="tag-chip__name">{{ tag.name }}</span>
              <span class="tag-chip__count">[ {{ tag.count }} ]</span>
              <AppIcon name="arrow-up-right" :size="10" class="tag-chip__arrow" />
            </RouterLink>
          </div>

          <div v-if="hasMore" class="tags-wall__more">
            <LoadMore @click="loadMore" />
          </div>
        </section>

        <EmptyState v-else text="暂无标签" hint="给文章添加标签后自动汇总" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.tags-hero__count {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--hud-sub);
}

.tags-hero__id {
  color: var(--hud-red);
}

.tags-wall {
  margin-top: 1.5rem;
  padding: 16px 18px;
  border: 1px solid var(--hud-line-2);
  background-color: var(--hud-panel);
  font-family: var(--hud-font);

  &__head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
  }

  &__square {
    flex: none;
    width: 9px;
    height: 9px;
    background: var(--hud-red);
  }

  &__title {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.06em;
    line-height: 1;
    color: var(--hud-white);
  }

  &__en {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.14em;
    color: var(--hud-sub);
  }

  &__count {
    margin-left: auto;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.1em;
    color: var(--hud-red);
    font-variant-numeric: tabular-nums;
  }

  &__grid {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  &__more {
    display: flex;
    justify-content: center;
    margin-top: 24px;
  }
}

.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 7px 10px;
  border: 1px solid var(--hud-line-2);
  font-size: 13px;
  line-height: 1;
  color: var(--hud-text);
  background-color: var(--hud-panel);
  transition: border-color 0.2s, color 0.2s, background-color 0.2s;

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    color: var(--hud-red);
    font-variant-numeric: tabular-nums;
  }

  &__name {
    white-space: nowrap;
    color: var(--hud-text);
  }

  &__count {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
    font-variant-numeric: tabular-nums;
  }

  &__arrow {
    color: var(--hud-sub);
    transition: color 0.2s, translate 0.25s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    color: var(--hud-white);
    background-color: rgb(230 57 70 / 6%);

    .tag-chip__name {
      color: var(--hud-white);
    }

    .tag-chip__count {
      color: var(--hud-red);
    }

    .tag-chip__arrow {
      color: var(--hud-red);
      translate: 2px -2px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .tag-chip__arrow {
    transition: none;
  }
}
</style>
