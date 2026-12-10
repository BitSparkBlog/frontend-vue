<script setup lang="ts">
import { computed } from 'vue';
import type { ArticleResource } from '@/types';
import AppIcon from '@/components/common/AppIcon.vue';

const props = defineProps<{ resource: ArticleResource }>();

const isPaid = computed(() => props.resource.mode === 'paid');
const size = computed(() => {
  const value = props.resource.size;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
});
</script>

<template>
  <div class="article-resource-card hud-frame">
    <div class="article-resource-card__head">
      <span class="article-resource-card__eyebrow">// ATTACHED_RESOURCE</span>
      <span class="article-resource-card__tag" :class="{ 'is-paid': isPaid }">
        {{ isPaid ? '付费资源' : '免费资源' }}
      </span>
    </div>
    <div class="article-resource-card__body">
      <AppIcon name="attachment" :size="22" class="article-resource-card__icon" />
      <div class="article-resource-card__meta">
        <span class="article-resource-card__name" :title="resource.name">{{ resource.name }}</span>
        <span class="article-resource-card__size">{{ size }}</span>
      </div>
      <a class="article-resource-card__download" :href="resource.url" download>
        <AppIcon name="download" :size="15" /> 下载
      </a>
    </div>
  </div>
</template>

<style scoped lang="scss">
.article-resource-card {
  margin: 2rem 0;
  padding: 14px 16px;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-panel);
  font-family: var(--hud-font);

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--hud-line-2);
  }

  &__eyebrow {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.12em;
    color: var(--hud-sub);
  }

  &__tag {
    padding: 2px 8px;
    border: 1px solid var(--hud-line-2);
    font-size: 11px;
    color: var(--hud-sub);

    &.is-paid {
      border-color: var(--hud-red);
      color: var(--hud-red);
    }
  }

  &__body {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  &__icon {
    flex: none;
    color: var(--hud-red);
  }

  &__meta {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 4px;
  }

  &__name {
    overflow: hidden;
    font-size: 13px;
    color: var(--hud-text);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__size {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
  }

  &__download {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 6px;
    padding: 7px 12px;
    border: 1px solid var(--hud-red);
    color: var(--hud-red);
    font-size: 12px;
    text-decoration: none;
    cursor: pointer;

    &:hover {
      background: var(--hud-red);
      color: #fff;
    }
  }
}
</style>
