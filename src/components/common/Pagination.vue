<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import FaIcon from './FaIcon.vue';

const props = withDefaults(
  defineProps<{
    current: number;
    total: number;
    pageSize?: number;
    /** 是否为路由模式（生成链接） */
    basePath?: string;
  }>(),
  {
    pageSize: 10,
    basePath: '',
  }
);

const emit = defineEmits<{ (e: 'change', page: number): void }>();

const pages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)));

/** 生成需要展示的页码（含省略号） */
/** 窄屏下只保留首尾页 + 当前页（最多 5 项），避免页码行数过多 */
const isCompact = ref(false);
let mediaQuery: MediaQueryList | undefined;
const syncCompact = (event: MediaQueryListEvent | MediaQueryList) => {
  isCompact.value = event.matches;
};
onMounted(() => {
  mediaQuery = window.matchMedia('(max-width: 640px)');
  syncCompact(mediaQuery);
  mediaQuery.addEventListener('change', syncCompact);
});
onUnmounted(() => mediaQuery?.removeEventListener('change', syncCompact));

const list = computed<(number | '...')[]>(() => {
  const total = pages.value;
  const cur = props.current;
  /* 窄屏只保留当前页，配合上一页/下一页 + 跳页区，保证一行放得下 */
  if (isCompact.value) return [props.current];
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const result: (number | '...')[] = [1];
  const start = Math.max(2, cur - 1);
  const end = Math.min(total - 1, cur + 1);
  if (start > 2) result.push('...');
  for (let i = start; i <= end; i++) result.push(i);
  if (end < total - 1) result.push('...');
  result.push(total);
  return result;
});

function go(page: number) {
  if (page < 1 || page > pages.value || page === props.current) return;
  emit('change', page);
}

/** 跳页输入：页码变化时同步回输入框 */
const jumpValue = ref(String(props.current));
watch(() => props.current, (v) => (jumpValue.value = String(v)));

function jump() {
  const n = Number(jumpValue.value);
  if (!Number.isInteger(n)) {
    jumpValue.value = String(props.current);
    return;
  }
  go(n);
  jumpValue.value = String(n < 1 || n > pages.value ? props.current : n);
}
</script>

<template>
  <nav v-if="pages > 1" class="pagination">
    <button class="page-btn" :disabled="current <= 1" aria-label="上一页" @click="go(current - 1)">
      <FaIcon name="angle-left" />
    </button>

    <template v-for="(item, index) in list" :key="index">
      <span v-if="item === '...'" class="pagination__ellipsis" aria-hidden="true">···</span>
      <RouterLink
        v-else-if="basePath"
        :to="`${basePath}/${item}`"
        class="page-btn"
        :class="{ 'page-btn--active': item === current }"
      >
        {{ item }}
      </RouterLink>
      <button
        v-else
        class="page-btn"
        :class="{ 'page-btn--active': item === current }"
        @click="go(item as number)"
      >
        {{ item }}
      </button>
    </template>

    <button class="page-btn" :disabled="current >= pages" aria-label="下一页" @click="go(current + 1)">
      <FaIcon name="angle-right" />
    </button>

    <span class="pagination__jump">
      <span class="pagination__label">跳至</span>
      <input
        v-model="jumpValue"
        class="pagination__input"
        type="number"
        min="1"
        :max="pages"
        :aria-label="`跳至第 1 至 ${pages} 页`"
        @keydown.enter="jump"
      />
      <span class="pagination__label">页</span>
      <button class="page-btn page-btn--go" @click="jump">GO</button>
    </span>
  </nav>
</template>

<style scoped lang="scss">
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px 0;

  &__ellipsis {
    padding: 0 4px;
    color: var(--hud-sub);
  }

  &__jump {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-left: 4px;
  }

  &__label {
    font-size: 13px;
    color: var(--hud-sub);
    white-space: nowrap;
  }

  &__input {
    width: 52px;
    height: 40px;
    padding: 0 8px;
    border: 1px solid var(--hud-line);
    border-radius: 0;
    background-color: var(--hud-panel);
    color: var(--hud-white);
    font-family: inherit;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    text-align: center;
    outline: none;
    transition: border-color 0.2s ease;

    &:focus {
      border-color: var(--hud-red);
    }

    /* 隐藏 number 类型的上下调节箭头，保持 HUD 硬边外观 */
    appearance: textfield;
    &::-webkit-inner-spin-button,
    &::-webkit-outer-spin-button {
      appearance: none;
      margin: 0;
    }
  }
}

.page-btn {
  display: inline-flex;
  min-width: 40px;
  height: 40px;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
  border: 1px solid var(--hud-line);
  border-radius: 0;
  background-color: var(--hud-panel);
  color: var(--hud-text);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  transition: border-color 0.2s ease, color 0.2s ease, background-color 0.2s ease;

  &:hover:not(:disabled) {
    border-color: var(--hud-red);
    color: var(--hud-red);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  &--active,
  &--go {
    border-color: var(--hud-red);
    background-color: var(--hud-red);
    color: #fff;

    &:hover:not(:disabled) {
      color: #fff;
    }
  }

  &--go {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.05em;
  }
}

/* 移动端：上一页 / 当前页 / 下一页 / 跳至 X 页 / GO 全部压在一行 */
@media (max-width: 640px) {
  .pagination {
    gap: 6px;
    padding: 18px 0;
    white-space: nowrap;
  }

  .page-btn {
    min-width: 36px;
    height: 36px;
    padding: 0 6px;
    font-size: 12px;
  }

  .pagination {
    &__ellipsis {
      padding: 0 2px;
    }

    &__jump {
      gap: 4px;
      margin-left: 0;
    }

    &__label {
      font-size: 11px;
    }

    &__input {
      width: 44px;
      height: 36px;
    }
  }
}
</style>
