<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';

const props = withDefaults(
  defineProps<{
    modelValue: number;
    total: number;
    pageSize?: number;
  }>(),
  { pageSize: 10 }
);

const emit = defineEmits<{ (e: 'update:modelValue', value: number): void }>();

const pageCount = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)));
const range = computed(() => {
  const half = 2;
  const start = Math.max(1, props.modelValue - half);
  const end = Math.min(pageCount.value, start + half * 2);
  const list: number[] = [];
  for (let i = start; i <= end; i += 1) list.push(i);
  return list;
});

function go(page: number) {
  if (page < 1 || page > pageCount.value || page === props.modelValue) return;
  emit('update:modelValue', page);
}
</script>

<template>
  <div class="admin-pager">
    <span class="admin-pager__meta">// PAGE {{ modelValue }} / {{ pageCount }} · {{ total }} ROWS</span>
    <div class="admin-pager__nav">
      <button class="admin-pager__btn" :disabled="modelValue <= 1" aria-label="上一页" @click="go(modelValue - 1)">
        <AppIcon name="ri-arrow-left-s-line" :size="14" />
      </button>
      <button
        v-for="p in range"
        :key="p"
        class="admin-pager__btn"
        :class="{ 'is-active': p === modelValue }"
        @click="go(p)"
      >
        {{ String(p).padStart(2, '0') }}
      </button>
      <button class="admin-pager__btn" :disabled="modelValue >= pageCount" aria-label="下一页" @click="go(modelValue + 1)">
        <AppIcon name="ri-arrow-right-s-line" :size="14" />
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.admin-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 14px;
  border-top: 1px solid var(--hud-line);

  &__meta {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.06em;
    color: var(--hud-sub);
  }

  &__nav {
    display: flex;
    gap: 4px;
  }

  &__btn {
    display: inline-flex;
    min-width: 28px;
    height: 28px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-line-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-sub);
    transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;

    &:hover:not(:disabled),
    &:focus-visible:not(:disabled) {
      outline: none;
      border-color: var(--hud-red);
      color: var(--hud-red);
    }

    &.is-active {
      border-color: var(--hud-red);
      color: #fff;
      background: var(--hud-red);
    }

    &:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
  }
}

@media (max-width: 640px) {
  .admin-pager {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;

    &__nav {
      justify-content: center;
    }
  }
}
</style>
