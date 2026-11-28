<script setup lang="ts">
import { computed, ref } from 'vue';
import { tagList, tagColors } from '@/mock';
import { articleList } from '@/mock';
import { getArticlesByTag } from '@/mock';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import Show from '@/components/common/Show.vue';
import FaIcon from '@/components/common/FaIcon.vue';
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

/** 背景飘动标签 */
const bgTags = tagList.slice(0, 14);
const totalArticles = articleList.length;

function colorOf(index: number) {
  return tagColors[index % tagColors.length];
}
</script>

<template>
  <div class="relative">
    <!-- 飘动背景标签 -->
    <div class="pointer-events-none fixed inset-0 overflow-hidden opacity-[0.06]">
      <span
        v-for="(t, i) in bgTags"
        :key="t.id"
        class="absolute text-6xl"
        :style="{
          left: `${(i * 17) % 85}%`,
          top: `${(i * 23) % 80}%`,
          animation: `floatTag ${8 + (i % 5) * 2}s ease-in-out infinite`,
          animationDelay: `${i * 0.4}s`,
        }"
      >
        {{ t.name }}
      </span>
    </div>

    <PageHeroHeader title="标签墙" subtitle="所有标签一览，点击查看相关文章">
      <template #extra>
        <p class="text-xs text-[var(--hud-sub)]">
          共 {{ tags.length }} 个标签 · {{ totalArticles }} 篇文章
        </p>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--narrow">
        <div class="flex flex-wrap justify-center gap-3">
          <RouterLink
            v-for="(tag, index) in visibleTags"
            :key="tag.id"
            :to="`/tag/${tag.id}`"
            v-reveal="{ delay: (index % 12) * 30 }"
            class="tag-chip"
            :style="{ '--c': tag.color || colorOf(index) }"
          >
            <FaIcon name="hashtag" size="11px" />
            <span>{{ tag.name }}</span>
            <span class="tag-chip__count">{{ tag.count }}</span>
          </RouterLink>
        </div>

        <div v-if="hasMore" class="mt-8 flex justify-center">
          <LoadMore @click="loadMore" />
        </div>

        <Show v-if="!tags.length" text="暂无标签" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 0;
  font-size: 14px;
  color: var(--c);
  border: 1px solid color-mix(in srgb, var(--c) 40%, transparent);
  background-color: color-mix(in srgb, var(--c) 9%, transparent);
  transition: all 0.3s cubic-bezier(0.22, 1, 0.36, 1);

  &:hover {
    color: #fff;
    background-color: var(--c);
    border-color: var(--c);
    transform: translateY(-4px) scale(1.04);
    box-shadow: 0 12px 22px -10px color-mix(in srgb, var(--c) 80%, transparent);
  }

  &__count {
    padding: 1px 7px;
    border-radius: 0;
    font-size: 11px;
    background-color: color-mix(in srgb, var(--c) 18%, transparent);
  }

  &:hover &__count {
    background-color: rgb(255 255 255 / 28%);
  }
}

@keyframes floatTag {
  0%,
  100% {
    transform: translateY(0) rotate(-2deg);
  }
  50% {
    transform: translateY(-16px) rotate(2deg);
  }
}
</style>
