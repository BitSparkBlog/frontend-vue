<script setup lang="ts">
import { computed } from 'vue';
import { commentList } from '@/data';
import { useSections } from '@/composables/useSection';
import { getRelativeTimeLabel } from '@/utils/dayFormat';
import Panel from '../common/Panel.vue';
import EmptyState from '../common/EmptyState.vue';

useSections(['site/commentList']);
const list = computed(() => commentList.slice(0, 5));

function pad(n: number) {
  return String(n).padStart(2, '0');
}
</script>

<template>
  <Panel title="最新评论" en="LATEST COMMENTS" :padding="false">
    <ul v-if="list.length" class="comment-list">
      <li v-for="(item, index) in list" :key="item.id" class="comment-item">
        <div class="comment-item__avatar">
          <img :src="item.avatar" alt="" width="32" height="32" loading="lazy" draggable="false" />
          <span class="comment-item__no" aria-hidden="true">{{ pad(index + 1) }}</span>
        </div>
        <div class="comment-item__body">
          <p class="comment-item__head">
            <span class="comment-item__name">{{ item.nickname }}</span>
            <time class="comment-item__time">{{ getRelativeTimeLabel(item.createTime) }}</time>
          </p>
          <p class="comment-item__text">{{ item.content }}</p>
        </div>
      </li>
    </ul>
    <EmptyState v-else compact text="暂无最新评论" hint="有评论后按时间倒序展示" />
  </Panel>
</template>

<style scoped lang="scss">
.comment-list {
  display: flex;
  flex-direction: column;
  padding: 0 16px 4px;
}

.comment-item {
  display: flex;
  gap: 10px;
  padding: 12px 0;
  border-bottom: 1px solid var(--hud-line);

  &:last-child {
    border-bottom: 0;
  }

  &__avatar {
    position: relative;
    flex: none;
    width: 32px;
    height: 32px;
    border: 1px solid var(--hud-line);
    background: var(--hud-panel-2);

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  /* 序号压在头像右下角，红底硬边小标 */
  &__no {
    position: absolute;
    right: -4px;
    bottom: -4px;
    display: inline-flex;
    min-width: 14px;
    height: 12px;
    align-items: center;
    justify-content: center;
    padding: 0 2px;
    background: var(--hud-red);
    font-size: 8px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    color: #fff;
  }

  &__body {
    min-width: 0;
    flex: 1 1 auto;
  }

  &__head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    /* 整数行高，避免面板高度带小数影响后续面板的标题线 */
    line-height: 14px;
  }

  &__name {
    overflow: hidden;
    font-size: 12px;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--hud-white);
  }

  &__time {
    flex: none;
    font-size: 10px;
    color: var(--hud-sub);
    white-space: nowrap;
  }

  &__text {
    display: -webkit-box;
    margin-top: 5px;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    font-size: 12px;
    line-height: 1.5;
    color: var(--hud-text);
  }
}
</style>
