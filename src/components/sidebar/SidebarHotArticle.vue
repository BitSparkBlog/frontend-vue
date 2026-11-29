<script setup lang="ts">
import { computed } from 'vue';
import { getHotArticles } from '@/data';
import { dayFormat } from '@/utils/dayFormat';
import Panel from '../common/Panel.vue';
import EmptyState from '../common/EmptyState.vue';

/* 数据异步到位后要跟着刷新，不能在 setup 时快照空数组 */
const articles = computed(() => getHotArticles(5));
</script>

<template>
  <Panel title="热门文章" en="HOT ARTICLES" :padding="false">
    <ul v-if="articles.length" class="hot-list">
      <li v-for="(item, index) in articles" :key="item.id" class="hot-item">
        <!-- 序号方块：前 3 名红底白字，其余描边底灰字 -->
        <span class="hot-rank" :class="index < 3 ? 'hot-rank--top' : 'hot-rank--rest'">
          {{ index + 1 }}
        </span>

        <div class="hot-item__body">
          <RouterLink :to="`/article/${item.id}`" class="hot-title">
            <span class="hot-title__slash" aria-hidden="true">/</span>{{ item.title }}
          </RouterLink>
          <p class="hot-meta">
            {{ dayFormat(item.createTime) }}
            <span class="hot-meta__dot" aria-hidden="true">·</span>
            {{ item.readCount }} 阅读
          </p>
        </div>
      </li>
    </ul>
    <EmptyState v-else compact text="暂无热门文章" hint="有阅读记录后自动排序" />
  </Panel>
</template>

<style scoped lang="scss">
.hot-list {
  display: flex;
  flex-direction: column;
  padding: 0 16px 6px;
}

.hot-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px 0;
  border-bottom: 1px solid var(--hud-line);

  &:last-child {
    border-bottom: 0;
  }
}

.hot-rank {
  display: inline-flex;
  width: 26px;
  height: 26px;
  flex: none;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;

  &--top {
    color: #fff;
    background-color: var(--hud-red);
  }

  &--rest {
    color: var(--hud-sub);
    background-color: transparent;
    border: 1px solid var(--hud-line);
  }
}

.hot-item__body {
  min-width: 0;
  flex: 1 1 auto;
  padding-top: 1px;
}

.hot-title {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 13px;
  font-weight: 600;
  /* 整数行高：小数行高会让面板高度带小数，累积后标题线落到半像素被抗锯齿 */
  line-height: 19px;
  /* 压过 hud.scss 全局 a 链接蓝色规则（其 :not 链特异性更高） */
  color: var(--hud-white) !important;
  transition: color 0.2s ease;

  &__slash {
    margin-right: 5px;
    color: var(--hud-red);
  }

  &:hover {
    color: var(--hud-red) !important;
  }
}

.hot-meta {
  margin-top: 5px;
  font-size: 11px;
  line-height: 15px;
  color: var(--hud-sub);
  font-variant-numeric: tabular-nums;

  &__dot {
    margin: 0 5px;
  }
}
</style>
