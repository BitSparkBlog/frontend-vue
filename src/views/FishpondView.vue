<script setup lang="ts">
import { computed, ref } from 'vue';
import { rssList } from '@/mock';
import { getRelativeTimeLabel } from '@/utils/dayFormat';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import MasonryGrid from '@/components/common/MasonryGrid.vue';
import FaIcon from '@/components/common/FaIcon.vue';
import LoadMore from '@/components/common/LoadMore.vue';

const sources = ['全部', ...Array.from(new Set(rssList.map((r) => r.source || ''))).filter(Boolean)];
const activeSource = ref('全部');

const filtered = computed(() =>
  activeSource.value === '全部' ? rssList : rssList.filter((r) => r.source === activeSource.value)
);

/** 加载更多 */
const loaded = ref(12);
const visible = computed(() => filtered.value.slice(0, loaded.value));
const hasMore = computed(() => loaded.value < filtered.value.length);

function changeSource(s: string) {
  activeSource.value = s;
  loaded.value = 12;
}
</script>

<template>
  <div>
    <PageHeroHeader title="鱼塘" subtitle="把散落在各处的好文章都捞回自己的鱼塘" />

    <div class="container-page">
      <div class="page-content page-content--wide">
        <!-- 来源过滤 -->
        <div class="mb-8 flex flex-wrap justify-center gap-2">
          <button
            v-for="s in sources"
            :key="s"
            class="source-chip"
            :class="{ 'source-chip--active': activeSource === s }"
            @click="changeSource(s)"
          >
            {{ s }}
          </button>
        </div>

        <MasonryGrid :cols="{ xs: 1, sm: 2, md: 3, lg: 4, xl: 5 }" :gap="16">
          <article
            v-for="(item, index) in visible"
            :key="item.id"
            v-reveal="{ delay: (index % 10) * 50 }"
            class="fish-card"
          >
            <div v-if="item.cover" class="fish-card__cover">
              <img :src="item.cover" :alt="item.title" loading="lazy" class="fish-card__img" />
            </div>

            <div class="p-4">
              <h3 class="fish-card__title">{{ item.title }}</h3>
              <p class="fish-card__desc">{{ item.description }}</p>

              <div class="fish-card__foot">
                <img :src="item.avatar" alt="" class="h-6 w-6 object-cover" />
                <span class="truncate text-[11.5px] text-[var(--hud-sub)]">{{ item.author }}</span>
                <span class="ml-auto shrink-0 text-[11px] text-[var(--hud-sub)]">
                  {{ getRelativeTimeLabel(item.createTime) }}
                </span>
              </div>
            </div>

            <a :href="item.link" target="_blank" rel="noopener noreferrer" class="fish-card__link">
              <FaIcon name="arrow-up-right-from-square" size="11px" /> 阅读原文
            </a>
          </article>
        </MasonryGrid>

        <div v-if="hasMore" class="mt-8 flex justify-center">
          <LoadMore @click="loaded += 12" />
        </div>
        <p v-else class="mt-8 text-center text-xs text-[var(--hud-sub)]">— 已经捞完啦 —</p>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.source-chip {
  padding: 6px 16px;
  border-radius: 0;
  font-size: 12.5px;
  color: var(--hud-sub);
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  transition: all 0.25s;

  &:hover {
    border-color: var(--hud-red);
    color: var(--hud-red);
  }

  &--active {
    color: #fff;
    background-color: var(--hud-red);
    border-color: var(--hud-red);
  }

  .dark & {
    color: var(--hud-sub);
    background-color: var(--hud-panel);
    border-color: var(--hud-line);

    &--active {
      color: #fff;
    }
  }
}

.fish-card {
  position: relative;
  overflow: hidden;
  border-radius: 0;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  transition: all 0.3s cubic-bezier(0.22, 1, 0.36, 1);

  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 18px 34px -18px rgb(0 0 0 / 32%);

    .fish-card__img {
      transform: scale(1.06);
    }

    .fish-card__link {
      opacity: 1;
    }
  }

  .dark & {
    border-color: var(--hud-line);
    background-color: var(--hud-panel);
  }

  &__cover {
    height: 140px;
    overflow: hidden;
  }

  &__img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &__title {
    font-size: 14.5px;
    font-weight: 600;
    line-height: 1.5;
    color: var(--hud-white);

    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;

    .dark & {
      color: #f1f3f5;
    }
  }

  &__desc {
    margin-top: 7px;
    font-size: 12.5px;
    line-height: 1.7;
    color: var(--hud-sub);

    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__foot {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px dashed var(--hud-line);

    .dark & {
      border-color: var(--hud-line);
    }
  }

  &__link {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 8px;
    font-size: 12px;
    color: var(--hud-red);
    border-top: 1px solid var(--hud-line);
    opacity: 0.75;
    transition: all 0.25s;

    &:hover {
      background-color: rgb(230 57 70 / 8%);
    }

    .dark & {
      border-color: var(--hud-line);
    }
  }
}

</style>
