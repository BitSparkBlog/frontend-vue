<script setup lang="ts">
import { Comment, Fragment, computed, onBeforeUnmount, onMounted, ref, useSlots, type VNode } from 'vue';

/**
 * MasonryGrid —— 响应式瀑布流容器
 *
 * 两种模式：
 * 1. 默认（CSS columns）：自动均衡列高，适合高度差异不大的内容（留言墙等）。
 *    缺点是填充顺序为「先满一列再下一列」。
 * 2. 传入 estimate 时启用 JS 分列：每张卡片进入当前最矮的一列，
 *    阅读顺序为左→右、上→下（小红书式），适合图片比例不一的卡片流。
 */
type Cols = number | { xs?: number; sm?: number; md?: number; lg?: number; xl?: number };

const props = withDefaults(
  defineProps<{
    cols?: Cols;
    gap?: number;
    /** 返回该卡片在给定列宽下的预估高度（px），传入即启用 JS 分列 */
    estimate?: (index: number, colWidth: number) => number;
  }>(),
  {
    cols: 4,
    gap: 16,
  }
);

const slots = useSlots();

const width = ref(typeof window !== 'undefined' ? window.innerWidth : 1280);

function onResize() {
  width.value = window.innerWidth;
}

/** 容器实际内容宽度：分列按真实列宽估算高度，否则列宽会系统性偏大 */
const root = ref<HTMLElement | null>(null);
const boxWidth = ref(0);
let observer: ResizeObserver | null = null;

onMounted(() => {
  window.addEventListener('resize', onResize, { passive: true });
  if (!root.value) return;
  observer = new ResizeObserver((entries) => {
    boxWidth.value = entries[0].contentRect.width;
  });
  observer.observe(root.value);
  boxWidth.value = root.value.clientWidth;
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize);
  observer?.disconnect();
});

const columnCount = computed(() => {
  if (typeof props.cols === 'number') return props.cols;
  const w = width.value;
  if (w < 480) return props.cols.xs ?? 1;
  if (w < 768) return props.cols.sm ?? props.cols.xs ?? 2;
  if (w < 1024) return props.cols.md ?? props.cols.sm ?? 3;
  if (w < 1440) return props.cols.lg ?? props.cols.md ?? 4;
  return props.cols.xl ?? props.cols.lg ?? props.cols.md ?? 4;
});

const styleObj = computed(() => ({
  columnCount: String(columnCount.value),
  columnGap: `${props.gap}px`,
}));

const items = computed<VNode[]>(() => {
  // slot 里写 v-for 时拿到的是一个 Fragment，需要摊平成真正的卡片节点
  const out: VNode[] = [];
  const walk = (list: VNode[]) => {
    list.forEach((vnode) => {
      if (!vnode || vnode.type === Comment) return;
      if (vnode.type === Fragment && Array.isArray(vnode.children)) walk(vnode.children as VNode[]);
      else out.push(vnode);
    });
  };
  walk(slots.default?.() ?? []);
  return out;
});

const tree = computed(() => {
  if (!props.estimate) return null;
  const count = columnCount.value;
  const estimate = props.estimate;
  const inner = boxWidth.value || width.value;
  const colWidth = (inner - props.gap * (count - 1)) / count;
  const buckets: VNode[][] = Array.from({ length: count }, () => []);
  const heights = new Array<number>(count).fill(0);

  items.value.forEach((vnode, index) => {
    let target = 0;
    for (let i = 1; i < count; i += 1) {
      if (heights[i] < heights[target]) target = i;
    }
    buckets[target].push(vnode);
    const raw = estimate(index, colWidth);
    // 估算值异常时退回一个默认高度，否则 NaN 会让后续比较全部失效、卡片全堆进第一列
    const h = Number.isFinite(raw) && raw > 0 ? raw : colWidth * 1.35;
    heights[target] += h + props.gap;
  });

  return buckets;
});
</script>

<template>
  <div v-if="tree" ref="root" class="masonry-flow" :style="{ gap: `${gap}px` }">
    <div v-for="(bucket, ci) in tree" :key="ci" class="masonry-flow__col" :style="{ gap: `${gap}px` }">
      <component :is="vnode" v-for="(vnode, vi) in bucket" :key="vnode.key ?? vi" />
    </div>
  </div>
  <div v-else ref="root" class="masonry" :style="styleObj">
    <slot />
  </div>
</template>

<style scoped lang="scss">
.masonry {
  width: 100%;

  :deep(> *) {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}

.masonry-flow {
  display: flex;
  align-items: flex-start;
  width: 100%;

  &__col {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-width: 0;
  }
}
</style>
