<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { getSiteStartDate } from '@/data';
import { useSections } from '@/composables/useSection';
import { getRunTime } from '@/utils/dayFormat';
import Panel from '../common/Panel.vue';

type RunTime = ReturnType<typeof getRunTime>;
useSections(['site/siteStartDate']);

const time = ref<RunTime>(getRunTime(getSiteStartDate()));
let timer: ReturnType<typeof setInterval> | null = null;

onMounted(() => {
  timer = setInterval(() => {
    time.value = getRunTime(getSiteStartDate());
  }, 1000);
});
onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});

const cells = computed(() => [
  { label: '年', value: String(time.value.years) },
  { label: '月', value: String(time.value.months) },
  { label: '日', value: String(time.value.days) },
  { label: '时', value: pad(time.value.hours) },
  { label: '分', value: pad(time.value.minutes) },
  { label: '秒', value: pad(time.value.seconds) },
]);

function pad(n: number) {
  return String(n).padStart(2, '0');
}
</script>

<template>
  <Panel title="站点运行" en="SITE RUNTIME">
    <div class="runtime">
      <!-- 完整运行时长：年月日时分秒 -->
      <div class="runtime-grid">
        <div
          v-for="item in cells"
          :key="item.label"
          class="runtime-cell"
          :class="{ 'runtime-cell--seconds': item.label === '秒' }"
        >
          <span class="runtime-num">
            <!-- 值变化时旧数字上滑消失、新数字从下方滑入 -->
            <Transition name="digit">
              <span :key="item.value" class="runtime-num__value">{{ item.value }}</span>
            </Transition>
          </span>
          <span class="runtime-label">{{ item.label }}</span>
        </div>
      </div>

      <p class="runtime-foot">
        已陪伴你 <span class="runtime-foot__num">{{ time.totalDays }}</span> 天
      </p>
    </div>
  </Panel>
</template>

<style scoped lang="scss">
.runtime {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}

.runtime-grid {
  display: grid;
  width: 100%;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;
}

.runtime-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 6px 0;
}

.runtime-cell--seconds .runtime-num {
  color: var(--hud-red);
}

.runtime-num {
  position: relative;
  display: block;
  width: 100%;
  height: 18px;
  overflow: hidden;
  font-size: 14px;
  font-weight: 700;
  line-height: 18px;
  color: var(--hud-white);
  font-variant-numeric: tabular-nums;

  &__value {
    position: absolute;
    inset: 0;
    text-align: center;
  }
}

/* 数字上滑：旧值向上滑出，新值从下方滑入 */
.digit-enter-active,
.digit-leave-active {
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease;
}

.digit-enter-from {
  transform: translateY(100%);
  opacity: 0;
}

.digit-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .digit-enter-active,
  .digit-leave-active {
    transition: none;
  }
}

.runtime-label {
  font-size: 10px;
  color: var(--hud-sub);
}

.runtime-foot {
  font-size: 12px;
  color: var(--hud-sub);

  &__num {
    font-weight: 700;
    color: var(--hud-red);
    font-variant-numeric: tabular-nums;
  }
}
</style>
