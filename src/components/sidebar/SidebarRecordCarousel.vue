<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { recordList } from '@/data';
import { useSections } from '@/composables/useSection';
import { getRelativeTimeLabel } from '@/utils/dayFormat';
import Panel from '../common/Panel.vue';
import EmptyState from '../common/EmptyState.vue';

useSections(['site/recordList']);
const list = computed(() => recordList.slice(0, 5));
const current = ref(0);
const paused = ref(false);
let timer: ReturnType<typeof setInterval> | null = null;

onMounted(() => {
  /* 尊重减少动态效果：系统开启后不自动轮播，仅手动切换 */
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  timer = setInterval(() => {
    if (paused.value || list.value.length === 0) return;
    current.value = (current.value + 1) % list.value.length;
  }, 4000);
});
onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});

function pad(n: number) {
  return String(n).padStart(2, '0');
}
</script>

<template>
  <Panel title="闪念速览" en="QUICK NOTES">
    <EmptyState v-if="!list.length" compact text="暂无闪念记录" hint="写下第一条闪念后展示" />
    <!-- 高度收一点，避免只有一行闪念时上下留白过大；hover 暂停自动轮播 -->
    <div v-else class="notes" @mouseenter="paused = true" @mouseleave="paused = false">
      <TransitionGroup name="record-fade">
        <article
          v-for="(item, index) in list"
          v-show="index === current"
          :key="item.id"
          class="notes__item"
        >
          <div class="notes__head">
            <span class="notes__no">REC {{ pad(index + 1) }}/{{ pad(list.length) }}</span>
            <span class="notes__time">{{ getRelativeTimeLabel(item.createTime) }}</span>
          </div>
          <p class="notes__text">{{ item.content }}</p>
          <div class="notes__foot">
            <span>{{ item.mood }} {{ item.location || '未知位置' }}</span>
          </div>
        </article>
      </TransitionGroup>

      <div class="notes__dots" role="group" aria-label="闪念切换">
        <button
          v-for="(item, index) in list"
          :key="item.id"
          class="notes__dot"
          :class="{ 'notes__dot--active': index === current }"
          :aria-label="`查看第 ${index + 1} 条闪念`"
          :aria-pressed="index === current"
          @click="current = index"
        />
      </div>
    </div>
  </Panel>
</template>

<style scoped lang="scss">
.notes {
  position: relative;
  height: 156px;
  font-family: var(--hud-font);

  &__item {
    position: absolute;
    inset: 0 0 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  &__no {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.14em;
    color: var(--hud-red);
    font-variant-numeric: tabular-nums;
  }

  &__time {
    font-size: 10px;
    color: var(--hud-sub);
    white-space: nowrap;
  }

  &__text {
    display: -webkit-box;
    flex: 1;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    font-size: 14px;
    line-height: 1.7;
    color: var(--hud-text);
  }

  &__foot {
    font-size: 11px;
    line-height: 1;
    color: var(--hud-sub);
  }

  /* 方形刻度指示器，与分页/角标同一套硬边语言 */
  &__dots {
    position: absolute;
    bottom: 0;
    left: 0;
    display: flex;
    gap: 4px;
  }

  &__dot {
    width: 14px;
    height: 4px;
    padding: 0;
    border: 1px solid var(--hud-line);
    border-radius: 0;
    background: transparent;
    cursor: pointer;
    transition: width 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;

    &:hover {
      border-color: var(--hud-red);
    }

    &--active {
      width: 28px;
      border-color: var(--hud-red);
      background: var(--hud-red);
    }

    &:focus-visible {
      outline: 2px solid var(--hud-red);
      outline-offset: 2px;
    }
  }
}

.record-fade-enter-active,
.record-fade-leave-active {
  transition: opacity 0.45s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

.record-fade-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.record-fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

@media (prefers-reduced-motion: reduce) {
  .record-fade-enter-active,
  .record-fade-leave-active,
  .notes__dot {
    transition: none;
  }
}
</style>
