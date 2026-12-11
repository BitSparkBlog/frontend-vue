<script setup lang="ts">
import { computed } from 'vue';
import { getTechnologyList } from '@/data';
import { useSections } from '@/composables/useSection';
import Panel from '../common/Panel.vue';
import EmptyState from '../common/EmptyState.vue';
useSections(['site/about']);
/* 显示全部技术栈；7 列网格自动换行，后台保存后立即生效 */
const items = computed(() => getTechnologyList());
</script>

<template>
  <Panel title="技术栈" en="TECH STACK" :padding="items.length > 0">
    <div v-if="items.length" class="study-cloud">
      <div v-for="item in items" :key="item.name" class="study-icon" :title="item.name">
        <AppIcon :name="item.icon" :type="item.icon === 'wind' || item.icon === 'database' || item.icon === 'server' ? 'solid' : 'brand'" />
      </div>
    </div>
    <EmptyState v-else compact text="暂无技术栈" hint="在后台完善技术栈信息" />
  </Panel>
</template>

<style scoped lang="scss">
.study-cloud {
  /* 7 列定宽网格，超出自动换行 */
  display: grid;
  grid-template-columns: repeat(7, 32px);
  justify-content: center;
  gap: 14px 10px;
  align-content: center;
  padding: 16px 14px;
}

.study-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 1px solid var(--hud-line);
  border-radius: 0;
  font-size: 14px;
  color: var(--hud-red);
  transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease, transform 0.2s ease;

  /* 只有 hover 时变色 + 放大，平时完全静止 */
  &:hover {
    border-color: var(--hud-red);
    color: #fff;
    background-color: var(--hud-red);
    transform: scale(1.15);
  }
}

@media (prefers-reduced-motion: reduce) {
  .study-icon {
    transition: none;

    &:hover {
      transform: none;
    }
  }
}
</style>
