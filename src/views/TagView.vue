<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { tagList, getArticlesByTag } from '@/data';
import { useConfigStore } from '@/stores/config';
import Slide from '@/components/home/Slide.vue';
import ClassicsCard from '@/components/article/ClassicsCard.vue';
import Pagination from '@/components/common/Pagination.vue';
import Empty from '@/components/common/Show.vue';

const route = useRoute();
const tagId = computed(() => String(route.params.id ?? ''));
const tag = computed(() => tagList.find((t) => t.id === tagId.value));

const config = useConfigStore();
const PAGE_SIZE = computed(() => Math.max(1, config.listPageSize || 8));
const page = ref(1);
const articles = computed(() => getArticlesByTag(tagId.value));
const pagedArticles = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE.value;
  return articles.value.slice(start, start + PAGE_SIZE.value);
});

const heroImage = computed(() => `https://picsum.photos/seed/tag-hero-${tagId.value}/1920/1080`);

useSection('site/tag');
</script>

<template>
  <div>
    <Slide
      :image="heroImage"
      :is-ripple="false"
      hero
      :subtitle="`该标签：${tag?.name ?? '-'} ~ 共计 ${articles.length} 篇文章`"
    />

    <div class="container-page">
      <div class="page-content page-content--narrow">
        <template v-if="pagedArticles.length">
          <div class="flex flex-col gap-5">
            <ClassicsCard
              v-for="(item, index) in pagedArticles"
              :key="item.id"
              v-reveal
              :article="item"
              :index="index"
            />
          </div>
          <Pagination :current="page" :total="articles.length" :page-size="PAGE_SIZE" @change="(p) => (page = p)" />
        </template>
        <Empty v-else text="该标签下暂无文章" />
      </div>
    </div>
  </div>
</template>
