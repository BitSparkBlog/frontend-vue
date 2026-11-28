<script setup lang="ts">
import { computed, ref } from 'vue';
import { useConfigStore } from '@/stores/config';
import { getHomeArticles, typedWords } from '@/mock';
import Slide from '@/components/home/Slide.vue';
import Swiper from '@/components/home/Swiper.vue';
import TheContainer from '@/components/layout/TheContainer.vue';
import TheSidebar from '@/components/sidebar/TheSidebar.vue';
import CardCard from '@/components/article/CardCard.vue';
import CateCards from '@/components/home/CateCards.vue';
import Pagination from '@/components/common/Pagination.vue';
import Show from '@/components/common/Show.vue';
import heroDark from '@/assets/image/hero_black.jpg';
import heroLight from '@/assets/image/hero_white.jpg';

const config = useConfigStore();
/** Hero 背景按主题切换：深色用 hero_black.jpg，浅色用 hero_white.jpg */
const heroImage = computed(() => (config.isDark ? heroDark : heroLight));

/** 长条文字卡一行一条：统一一页 5 条 */
const PAGE_SIZE = 5;

const page = ref(1);
const allArticles = getHomeArticles();
const total = computed(() => allArticles.length);

const pagedArticles = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE;
  return allArticles.slice(start, start + PAGE_SIZE);
});
</script>

<template>
  <div>
    <!-- Hero -->
    <Slide
      :image="heroImage"
      :full-image="config.fullImage"
      hero
      :subtitle-words="typedWords"
    />

    <TheContainer>
      <div class="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
        <!-- 主内容 -->
        <div class="min-w-0">
          <!-- 轮播：移动端（<768）不展示，仅桌面保留；640~767 容器不留边、这里补 10px -->
          <div class="mb-5 hidden px-0 sm:px-2.5 md:block md:px-0">
            <Swiper />
          </div>

          <!-- 分类入口：放在最新文章之前，桌面 3 列 / 手机 2 列；移动端顶替轮播的位置补上边距 -->
          <div class="mt-5 md:mt-0 md:px-0">
            <CateCards />
          </div>

          <!-- 标题行：参考深色状态标签（红方块 + 中文 + 绿点状态词），篇数留在标签外右侧 -->
          <div class="mb-4 flex items-center justify-between gap-3  md:px-0">
            <div class="section-tag">
              <span class="section-tag__square" aria-hidden="true" />
              <span class="section-tag__title">最新文章</span>
              <span class="section-tag__status">
                <span class="section-tag__dot" aria-hidden="true" />
                LATEST
              </span>
            </div>
            <span class="section-tag__count">共 {{ total }} 篇</span>
          </div>

          <!-- 文章列表：长条文字卡，一行一条 -->
          <template v-if="pagedArticles.length">
            <!-- 容器在 <768 不留边，这层自己补 10px；卡间距 14px 对齐参考图，桌面贴版心 -->
            <div class="flex flex-col gap-3.5 md:px-0">
              <CardCard
                v-for="item in pagedArticles"
                :key="item.id"
                v-reveal
                :article="item"
              />
            </div>

            <Pagination :current="page" :total="total" :page-size="PAGE_SIZE" @change="(p) => (page = p)" />
          </template>

          <Show v-else text="还没有文章哦" />
        </div>

        <!-- 侧边栏 -->
        <TheSidebar />
      </div>
    </TheContainer>
  </div>
</template>
