<script setup lang="ts">
import { useSections } from '@/composables/useSection';
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { tagList, getArticlesByTag } from '@/data';
import { siteData } from '@/stores/siteState';
import { useConfigStore } from '@/stores/config';
import Slide from '@/components/home/Slide.vue';
import TheContainer from '@/components/layout/TheContainer.vue';
import TheSidebar from '@/components/sidebar/TheSidebar.vue';
import CardCard from '@/components/article/CardCard.vue';
import Pagination from '@/components/common/Pagination.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import heroDark from '@/assets/image/hero_black.jpg';
import heroLight from '@/assets/image/hero_white.jpg';

const route = useRoute();
const tagId = computed(() => String(route.params.id ?? ''));
const tag = computed(() => tagList.find((t) => t.id === tagId.value));

const config = useConfigStore();
/** Hero 背景与首页同源：后台按主题上传的图片优先，未配置回退内置 Hero */
const heroImage = computed(() => {
  const configured = config.isDark
    ? siteData.webConfig.homeBgDark ?? ''
    : siteData.webConfig.homeBgLight ?? '';
  return configured || (config.isDark ? heroDark : heroLight);
});

/** 文章分页：每页条数由后台「显示设置」统一控制 */
const PAGE_SIZE = computed(() => Math.max(1, config.listPageSize || 8));
const page = ref(1);
const articles = computed(() => getArticlesByTag(tagId.value));
const pagedArticles = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE.value;
  return articles.value.slice(start, start + PAGE_SIZE.value);
});
watch(tagId, () => (page.value = 1));

/** 相邻标签：按真实文章数排序，提供横向跳转入口 */
const siblingTags = computed(() =>
  tagList
    .filter((item) => item.id !== tagId.value)
    .map((item) => ({
      ...item,
      count: getArticlesByTag(item.id).length || item.articleCount || 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
);

const pad = (n: number) => String(n).padStart(2, '0');

useSections(['site/tagList', 'site/articleList']);
</script>

<template>
  <div>
    <!-- Hero：与首页 / 分类页同款 Slide，背景走站点统一配置 -->
    <Slide :image="heroImage" :starry="true" :is-ripple="true">
      <div class="tag-hero-inner">
        <p class="tag-hero__eyebrow">// TAG_INDEX · NO.{{ tagId.slice(0, 8).toUpperCase() }}</p>
        <h1 class="tag-hero__title">
          <span class="tag-hero__bracket" aria-hidden="true">[</span>
          <span class="tag-hero__hash" aria-hidden="true">#</span>
          {{ tag?.name ?? '未知标签' }}
          <span class="tag-hero__bracket" aria-hidden="true">]</span>
        </h1>
        <p class="tag-hero__count">{{ articles.length }} ARTICLES LOADED</p>
      </div>
    </Slide>

    <TheContainer>
      <div class="page-content">
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
          <!-- 主内容 -->
          <div class="min-w-0">
            <!-- 返回标签墙 -->
            <RouterLink to="/tags" class="tag-back">
              <span class="tag-back__arrow" aria-hidden="true">[&larr;]</span>
              标签墙
            </RouterLink>

            <!-- 相邻标签：按文章数排序，最多 8 个 -->
            <div v-if="siblingTags.length" class="tag-chips">
              <span class="tag-chips__label">
                <span class="tag-chips__square" aria-hidden="true" />
                RELATED_TAGS
              </span>
              <RouterLink
                v-for="(item, index) in siblingTags"
                :key="item.id"
                :to="`/tag/${item.id}`"
                class="tag-chip"
              >
                <span class="tag-chip__no">{{ pad(index + 1) }}</span>
                <span class="tag-chip__name">#{{ item.name }}</span>
                <span class="tag-chip__count">[ {{ item.count }} ]</span>
                <span class="tag-chip__arrow" aria-hidden="true">&#8599;</span>
              </RouterLink>
            </div>

            <!-- 文章列表：复用首页同款 HUD 长条卡，桌面一行两个 -->
            <template v-if="pagedArticles.length">
              <div class="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                <CardCard
                  v-for="item in pagedArticles"
                  :key="item.id"
                  v-reveal
                  :article="item"
                />
              </div>
              <Pagination
                :current="page"
                :total="articles.length"
                :page-size="PAGE_SIZE"
                @change="(p) => (page = p)"
              />
            </template>
            <EmptyState
              v-else
              text="该标签下暂无文章"
              hint="给文章添加此标签后自动汇总"
            />
          </div>

          <!-- 侧边栏：与首页一致 -->
          <TheSidebar />
        </div>
      </div>
    </TheContainer>
  </div>
</template>

<style scoped lang="scss">
/* Slide 内的标签 Hero：前景统一走 on-media token，深色图片上保持可读 */
.tag-hero-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  color: var(--hud-on-media);
  text-align: center;
}

.tag-hero__eyebrow {
  margin: 0;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.14em;
  color: var(--hud-on-media-sub);
}

.tag-hero__title {
  display: inline-flex;
  align-items: baseline;
  gap: 0.2em;
  margin: 0;
  font-size: clamp(1.6rem, 1.2rem + 2vw, 2.5rem);
  font-weight: 700;
  line-height: 1.25;
  text-shadow: var(--hud-on-media-shadow);

  @media (min-width: 768px) {
    font-size: clamp(2rem, 1.4rem + 2vw, 3rem);
  }
}

.tag-hero__bracket {
  color: var(--hud-on-media-red);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-weight: 400;
}

.tag-hero__hash {
  color: var(--hud-on-media-red);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-weight: 400;
}

.tag-hero__count {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--hud-on-media-sub);
}

.tag-back {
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

.tag-chips {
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

.tag-chip {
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
    font-variant-numeric: tabular-nums;
  }

  &__count {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
    font-variant-numeric: tabular-nums;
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
  .tag-back,
  .tag-chip,
  .tag-chip__arrow {
    transition: none;
  }
}
</style>
