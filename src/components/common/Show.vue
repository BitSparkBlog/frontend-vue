<script setup lang="ts">
import emptyImg from '@/assets/svg/other/empty.svg';

withDefaults(
  defineProps<{
    text?: string;
    height?: string;
  }>(),
  {
    text: '暂无数据',
    height: '260px',
  }
);
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-3" :style="{ minHeight: height }">
    <img :src="emptyImg" alt="empty" class="w-40 opacity-70 dark:opacity-40" />
    <p class="text-sm text-gray-400 dark:text-gray-500">{{ text }}</p>
  </div>
</template>
