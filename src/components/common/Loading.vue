<script setup lang="ts">
import loadingImg from '@/assets/svg/other/loading.svg';

withDefaults(
  defineProps<{
    text?: string;
    overlay?: boolean;
    height?: string;
    showProgress?: boolean;
    progress?: number;
  }>(),
  {
    text: '加载中...',
    overlay: false,
    height: '200px',
    showProgress: false,
    progress: 0,
  }
);
</script>

<template>
  <div
    class="loading-wrap flex flex-col items-center justify-center gap-3"
    :class="overlay ? 'fixed inset-0 z-[999] bg-[#e8e8e8]/85 dark:bg-[#0c0c0e]/85' : ''"
    :style="overlay ? undefined : { minHeight: height }"
  >
    <img :src="loadingImg" alt="loading" class="w-14 animate-spin-slow" />
    <p v-if="text" class="text-sm text-[#888a90]">{{ text }}</p>
    <div v-if="showProgress" class="h-1 w-40 overflow-hidden bg-[#dcdce1] dark:bg-[#26282d]">
      <div class="h-full bg-primary transition-all duration-300" :style="{ width: `${progress}%` }" />
    </div>
  </div>
</template>

<style scoped>
.animate-spin-slow {
  animation: spin 1.4s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
