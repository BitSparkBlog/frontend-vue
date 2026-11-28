<script setup lang="ts">
import type { Article } from '@/types';
import ArticleMeta from './ArticleMeta.vue';

defineProps<{ article: Article; index: number }>();
</script>

<template>
  <article
    class="classics group"
    :class="index % 2 === 1 ? 'classics--right' : 'classics--left'"
  >
    <!-- 背景图 + 模糊 -->
    <div
      class="classics__bg"
      :style="{ backgroundImage: `url(${article.cover})` }"
    />

    <!-- 侧图（奇偶交替斜切） -->
    <div class="classics__img-wrap">
      <img :src="article.cover" :alt="article.title" loading="lazy" class="classics__img" />
    </div>

    <!-- 内容 -->
    <div class="classics__content">
      <RouterLink :to="`/article/${article.id}`" class="classics__title">
        {{ article.title }}
      </RouterLink>
      <p class="classics__abstract">{{ article.abstract }}</p>
      <ArticleMeta :article="article" />
    </div>
  </article>
</template>

<style scoped lang="scss">
.classics {
  position: relative;
  height: 190px;
  border-radius: 10px;
  overflow: hidden;
  transition: transform 0.3s, box-shadow 0.3s;

  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 10px 24px -8px rgba(0, 0, 0, 0.25);
  }

  @media (min-width: 768px) {
    height: 240px;
  }

  @media (min-width: 1024px) {
    height: 208px;
  }

  @media (min-width: 1280px) {
    height: 240px;
  }

  &__bg {
    position: absolute;
    inset: 0;
    background-size: cover;
    background-position: center;
    filter: blur(2.5rem) brightness(0.6);
    transform: scale(1.2);
  }

  &__img-wrap {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 45%;
    overflow: hidden;

    .classics--left & {
      right: 0;
    }

    .classics--right & {
      left: 0;
    }
  }

  &__img {
    width: 100%;
    height: 100%;
    object-fit: cover;

    .classics--left & {
      clip-path: polygon(25% 0, 100% 0, 100% 100%, 0 100%);
    }

    .classics--right & {
      clip-path: polygon(0 0, 75% 0, 100% 100%, 0 100%);
    }
  }

  &__content {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 12px;
    height: 100%;
    width: 58%;
    padding: 1.25rem 1.5rem;
    color: #fff;

    .classics--left & {
      align-items: flex-start;
      text-align: left;
    }

    .classics--right & {
      margin-left: auto;
      align-items: flex-start;
      text-align: left;
    }
  }

  &__title {
    font-size: 1.15rem;
    font-weight: 600;
    color: #fff;
    text-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
    transition: color 0.25s;

    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;

    &:hover {
      color: #e63946;
    }
  }

  &__abstract {
    font-size: 0.85rem;
    line-height: 1.6;
    color: rgba(255, 255, 255, 0.82);

    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;

    @media (max-width: 767px) {
      display: none;
    }
  }

  :deep(.text-gray-400),
  :deep(.text-gray-500) {
    color: rgba(255, 255, 255, 0.7);
  }

  :deep(.text-gray-300),
  :deep(.text-gray-600) {
    color: rgba(255, 255, 255, 0.35);
  }

  :deep(a) {
    color: rgba(255, 255, 255, 0.8);

    &:hover {
      color: #e63946;
    }
  }
}
</style>
