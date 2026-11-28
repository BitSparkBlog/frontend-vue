<script setup lang="ts">
import type { Article } from '@/types';
import { dayFormat } from '@/utils/dayFormat';
import FaIcon from '../common/FaIcon.vue';

defineProps<{ article: Article }>();
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 text-[13px] text-gray-400 dark:text-gray-500">
    <span class="meta-date flex items-center gap-2">
      <span class="flex items-center gap-1">
        <FaIcon name="calendar-days" size="12px" />
        {{ dayFormat(article.createTime) }}
      </span>
      <span class="text-gray-300 dark:text-gray-600">|</span>
    </span>
    <span class="flex items-center gap-1">
      <FaIcon name="eye" size="12px" />
      {{ article.readCount }}
    </span>
    <span class="meta-cates flex items-center gap-2">
      <span class="text-gray-300 dark:text-gray-600">|</span>
      <RouterLink
        v-for="cate in article.cateList"
        :key="cate.id"
        :to="`/cate/${cate.id}`"
        class="transition-colors hover:text-primary"
      >
        {{ cate.name }}
      </RouterLink>
    </span>
  </div>
</template>
