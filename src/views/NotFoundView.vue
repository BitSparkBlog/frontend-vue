<script setup lang="ts">
import { useRouter } from 'vue-router';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';

const router = useRouter();
</script>

<template>
  <div>
    <PageHeroHeader title="404" subtitle="你要找的页面好像走丢了…" height="320px" />

    <div class="container-page">
      <div class="mx-auto flex max-w-2xl flex-col items-center py-12">
        <img src="@/assets/image/404.png" alt="404" class="w-64 opacity-90 dark:opacity-70" />
        <p class="mt-6 text-sm text-[var(--hud-sub)]">
          页面不存在、已被删除，或者链接输入有误。
        </p>
        <div class="mt-6 flex gap-3">
          <button class="bg-[var(--hud-red)] px-6 py-2.5 text-sm text-white hover:opacity-85" @click="router.push('/')">
            返回首页
          </button>
          <button class="border border-[var(--hud-line)] px-6 py-2.5 text-sm text-[var(--hud-sub)] transition-all hover:border-[var(--hud-red)] hover:text-[var(--hud-red)] " @click="router.back()">
            返回上一页
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
