<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useRouter } from 'vue-router';
import { useConfigStore } from '@/stores/config';
import { loadSection } from '@/stores/siteState';
import { articleList } from '@/data';
import { dayFormat } from '@/utils/dayFormat';

const config = useConfigStore();
const { searchOpen } = storeToRefs(config);
const router = useRouter();

const keyword = ref('');
const inputRef = ref<HTMLInputElement | null>(null);

const results = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  if (!kw) return [];
  return articleList
    .filter(
      (a) =>
        a.title.toLowerCase().includes(kw) ||
        a.abstract?.toLowerCase().includes(kw) ||
        a.tagList?.some((t) => t.name.toLowerCase().includes(kw))
    )
    .slice(0, 8);
});

watch(searchOpen, async (val) => {
  if (val) {
    keyword.value = '';
    void Promise.allSettled([
      loadSection('site', 'articleList'),
      loadSection('site', 'tagList'),
    ]);
    document.body.style.overflow = 'hidden';
    await nextTick();
    inputRef.value?.focus();
  } else {
    document.body.style.overflow = '';
  }
});

function close() {
  searchOpen.value = false;
}

function go(id: string) {
  close();
  router.push(`/article/${id}`);
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') close();
}
</script>

<template>
  <Teleport to="body">
    <Transition name="search">
      <div
        v-if="searchOpen"
        class="fixed inset-0 z-[500] flex items-start justify-center bg-black/40 px-4 pt-[12vh] backdrop-blur-[2px]"
        @click.self="close"
        @keydown="onKeydown"
      >
        <div class="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl dark:border-[#3d4654] dark:bg-black-b">
          <div class="flex items-center gap-3 border-b border-border px-4 py-3 dark:border-[#3d4654]">
            <AppIcon name="magnifying-glass" class="text-gray-400" />
            <input
              ref="inputRef"
              v-model="keyword"
              type="text"
              placeholder="搜索文章标题、摘要或标签…"
              class="flex-1 bg-transparent text-[15px] text-foreground outline-none placeholder:text-gray-400 dark:text-gray-100"
            />
            <button class="rounded-md px-2 py-0.5 text-xs text-gray-400" @click="close">ESC</button>
          </div>

          <div class="max-h-[52vh] overflow-y-auto p-2">
            <template v-if="keyword && results.length">
              <button
                v-for="item in results"
                :key="item.id"
                class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-primary/8"
                @click="go(item.id)"
              >
                <img :src="item.cover" alt="" class="h-10 w-14 rounded-md object-cover" />
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium text-foreground dark:text-gray-100">{{ item.title }}</p>
                  <p class="mt-0.5 text-xs text-gray-400">{{ dayFormat(item.createTime) }} · {{ item.readCount }} 阅读</p>
                </div>
              </button>
            </template>

            <div v-else-if="keyword" class="py-10 text-center text-sm text-gray-400">
              <AppIcon name="face-frown" class="mb-2 text-2xl" />
              <p>没有找到与「{{ keyword }}」相关的内容</p>
            </div>

            <div v-else class="py-8 text-center text-sm text-gray-400">
              <p>输入关键词开始搜索，支持标题 / 摘要 / 标签</p>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
.search-enter-active,
.search-leave-active {
  transition: opacity 0.22s ease;
}
.search-enter-from,
.search-leave-to {
  opacity: 0;
}
.search-enter-active > div,
.search-leave-active > div {
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}
.search-enter-from > div,
.search-leave-to > div {
  transform: translateY(-14px) scale(0.98);
}
</style>
