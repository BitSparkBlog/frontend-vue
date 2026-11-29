<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, ref } from 'vue';
import { echoList } from '@/data';
import { getRelativeTimeLabel } from '@/utils/dayFormat';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import MasonryGrid from '@/components/common/MasonryGrid.vue';
import LoadMore from '@/components/common/LoadMore.vue';
import EmptyState from '@/components/common/EmptyState.vue';

const pad = (n: number) => String(n).padStart(2, '0');

const loaded = ref(12);
const visible = computed(() => echoList.slice(0, loaded.value));
const hasMore = computed(() => loaded.value < echoList.length);

useSection('site/echoes');
</script>

<template>
  <div>
    <PageHeroHeader title="回声" subtitle="这里汇集了来自各处的评论与声音">
      <template #extra>
        <span class="hero-readout">// ECHO_LOG [ {{ pad(echoList.length) }} VOICES ]</span>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--wide">
        <EmptyState v-if="!echoList.length" text="暂无回声" hint="有评论与声音后自动汇集" />
        <MasonryGrid v-else :cols="{ xs: 1, sm: 2, md: 3, lg: 4 }" :gap="16">
          <article
            v-for="(item, index) in visible"
            :key="item.id"
            v-reveal="{ delay: (index % 8) * 55 }"
            class="echo-card hud-frame"
          >
            <div class="echo-card__bar">
              <span class="echo-card__id">// ECHO_{{ pad(index + 1) }}</span>
              <span class="echo-card__no">[ {{ pad(index + 1) }} ]</span>
            </div>

            <div class="echo-card__body">
              <div class="echo-card__author">
                <img :src="item.avatar" alt="" class="echo-card__avatar" />
                <div class="echo-card__meta">
                  <span class="echo-card__nickname">{{ item.nickname }}</span>
                  <span class="echo-card__time">{{ getRelativeTimeLabel(item.createTime) }}</span>
                </div>
              </div>

              <p class="echo-card__content">{{ item.content }}</p>

              <RouterLink
                v-if="item.articleTitle"
                :to="`/article/${item.articleId}`"
                class="echo-card__source"
              >
                <AppIcon name="book-open" size="11px" />
                <span class="echo-card__source-text">{{ item.articleTitle }}</span>
                <AppIcon name="arrow-right-up" size="11px" class="echo-card__arrow" />
              </RouterLink>
            </div>
          </article>
        </MasonryGrid>

        <div v-if="hasMore" class="echo-load">
          <LoadMore @click="loaded += 12" />
        </div>
        <div v-else class="echo-foot">
          <span class="echo-foot__line" aria-hidden="true" />
          <span class="echo-foot__text">// END_OF_FEED · {{ pad(visible.length) }} VOICES LOADED</span>
          <span class="echo-foot__line" aria-hidden="true" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* Hero 终端读数 */
.hero-readout {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--hud-red);
}

/* 回声卡：hud-frame 网格底 + 四角角标（禁用彩色） */
.echo-card {
  margin-bottom: 16px;
  border: 1px solid var(--hud-line);
  background: var(--hud-panel);
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
    background: var(--hud-panel-2);
  }

  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 14px;
    border-bottom: 1px solid var(--hud-line);
  }

  &__id,
  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.06em;
  }

  &__id {
    color: var(--hud-red);
  }

  &__no {
    color: var(--hud-sub);
  }

  &__body {
    padding: 14px 16px 16px;
  }

  &__author {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  &__avatar {
    flex: none;
    width: 36px;
    height: 36px;
    object-fit: cover;
    border: 1px solid var(--hud-line);
  }

  &__meta {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 3px;
  }

  &__nickname {
    overflow: hidden;
    font-size: 13px;
    font-weight: 600;
    color: var(--hud-white);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__time {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10.5px;
    color: var(--hud-sub);
  }

  &__content {
    margin-top: 12px;
    font-size: 13.5px;
    line-height: 1.8;
    color: var(--hud-text);
    overflow-wrap: break-word;
  }

  &__source {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--hud-line);
    font-size: 11.5px;
    color: var(--hud-red);
    transition: color 0.2s ease;

    &:hover,
    &:focus-visible {
      outline: none;
      color: var(--hud-white);

      .echo-card__arrow {
        color: var(--hud-red);
      }
    }
  }

  &__source-text {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__arrow {
    flex: none;
  }
}

/* 加载与尾条 */
.echo-load {
  display: flex;
  justify-content: center;
  margin-top: 26px;
}

.echo-foot {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 26px;

  &__line {
    flex: 1;
    height: 1px;
    background: var(--hud-line);
  }

  &__text {
    flex: none;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }
}

@media (prefers-reduced-motion: reduce) {
  .echo-card,
  .echo-card__source {
    transition: none;
  }
}
</style>
