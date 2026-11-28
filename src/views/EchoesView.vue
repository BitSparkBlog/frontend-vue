<script setup lang="ts">
import { computed, ref } from 'vue';
import { echoList } from '@/mock';
import { getRelativeTimeLabel } from '@/utils/dayFormat';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import MasonryGrid from '@/components/common/MasonryGrid.vue';
import FaIcon from '@/components/common/FaIcon.vue';
import LoadMore from '@/components/common/LoadMore.vue';

const loaded = ref(12);
const visible = computed(() => echoList.slice(0, loaded.value));
const hasMore = computed(() => loaded.value < echoList.length);

/** 4 种情绪语义色（HUD：统一面板底 + 左侧竖条区分，不用渐变填充） */
const tones = ['#e63946', '#a78bfa', '#2fa878', '#f59e0b'];
</script>

<template>
  <div>
    <PageHeroHeader title="回声" subtitle="这里汇集了来自各处的评论与声音" />

    <div class="container-page">
      <div class="page-content page-content--wide">
        <MasonryGrid :cols="{ xs: 1, sm: 2, md: 3, lg: 4 }" :gap="16">
          <article
            v-for="(item, index) in visible"
            :key="item.id"
            v-reveal="{ delay: (index % 8) * 55 }"
            class="echo-card"
            :style="{ '--tone': tones[item.tone ?? 0] }"
          >

            <div class="flex items-center gap-3">
              <img :src="item.avatar" alt="" class="h-9 w-9 object-cover" />
              <div class="min-w-0 flex-1">
                <p class="text-[13px] font-semibold text-[var(--hud-white)]">{{ item.nickname }}</p>
                <p class="text-[11px] text-[var(--hud-sub)]">{{ getRelativeTimeLabel(item.createTime) }}</p>
              </div>
            </div>

            <p class="echo-card__content">{{ item.content }}</p>

            <RouterLink
              v-if="item.articleTitle"
              :to="`/article/${item.articleId}`"
              class="echo-card__source"
            >
              <FaIcon name="book-open" size="11px" />
              <span class="truncate">{{ item.articleTitle }}</span>
            </RouterLink>
          </article>
        </MasonryGrid>

        <div v-if="hasMore" class="mt-8 flex justify-center">
          <LoadMore @click="loaded += 12" />
        </div>
        <p v-else class="mt-8 text-center text-xs text-[var(--hud-sub)]">— 没有更多回声了 —</p>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.echo-card {
  position: relative;
  padding: 18px 18px 18px 22px;
  background: var(--hud-panel);
  border: 1px solid var(--hud-line);

  /* 情绪语义色：左侧 3px 竖条，HUD 硬边、无渐变无位移 */
  &::before {
    content: '';
    position: absolute;
    top: -1px;
    bottom: -1px;
    left: -1px;
    width: 3px;
    background: var(--tone);
  }

  &:hover {
    border-color: var(--hud-red);
  }

  &__content {
    position: relative;
    z-index: 1;
    margin-top: 12px;
    font-size: 13.5px;
    line-height: 1.8;
    color: var(--hud-text);
    word-break: break-word;
  }

  &__source {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px dashed rgb(0 0 0 / 10%);
    font-size: 11.5px;
    color: var(--hud-red);
    transition: opacity 0.2s;

    &:hover {
      opacity: 0.75;
    }

    .dark & {
      border-color: rgb(255 255 255 / 12%);
    }
  }
}

</style>
