<script setup lang="ts">
import { computed } from 'vue';
import type { Article } from '@/types';
import { dayFormat } from '@/utils/dayFormat';
import { coverRatio } from '@/utils/waterfall';
import FaIcon from '../common/FaIcon.vue';

const props = defineProps<{ article: Article }>();

/** 封面比例按 id 取模，保证每次渲染一致，同时让列高错落 */
const ratio = computed(() => coverRatio(props.article.id));
const cate = computed(() => props.article.cateList?.[0]?.name ?? '随笔');

const likes = computed(() => {
  const n = props.article.likeCount ?? 0;
  if (n >= 10000) return `${(n / 10000).toFixed(1).replace(/\.0$/, '')}万`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
});
</script>

<template>
  <RouterLink
    :to="`/article/${article.id}`"
    :title="dayFormat(article.createTime)"
    class="waterfall group block overflow-hidden bg-surface dark:bg-black-b"
  >
    <!-- 封面：高度由比例决定，图片主导 -->
    <div
      class="relative w-full overflow-hidden bg-gray-100 dark:bg-[#333b45]"
      :style="{ aspectRatio: String(ratio) }"
    >
      <img
        :src="article.cover"
        :alt="article.title"
        loading="lazy"
        decoding="async"
        class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
      />
    </div>

    <div class="px-2.5 pb-3 pt-2">
      <h3
        class="text-[13px] font-medium leading-[1.45] text-foreground line-clamp-2 lg:min-h-[2.9em] lg:text-sm dark:text-gray-100"
      >
        {{ article.title }}
      </h3>

      <div class="mt-2 flex items-center justify-between gap-2 text-[11px] text-gray-400 dark:text-gray-500">
        <span class="truncate">#{{ cate }}</span>
        <span class="flex shrink-0 items-center gap-[3px] tabular-nums">
          <FaIcon name="heart" size="10px" />
          {{ likes }}
        </span>
      </div>
    </div>
  </RouterLink>
</template>
