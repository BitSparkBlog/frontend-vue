<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts/core';
import { LineChart, PieChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import { useConfigStore } from '@/stores/config';
import {
  adminActivities,
  adminStats,
  categoryDistribution,
  trafficTrend,
} from '@/data/admin';

echarts.use([LineChart, PieChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

const config = useConfigStore();
const trendRef = ref<HTMLElement | null>(null);
const pieRef = ref<HTMLElement | null>(null);
let trendChart: echarts.ECharts | null = null;
let pieChart: echarts.ECharts | null = null;

const now = new Date();
const today = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
const weekday = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][now.getDay()];

const activityIcon = (type: string) =>
  ({
    article: 'ri-file-list-3-line',
    comment: 'ri-chat-3-line',
    message: 'ri-message-3-line',
    link: 'ri-link',
    system: 'ri-settings-3-line',
  })[type] ?? 'ri-information-line';

const systemRows = computed(() => [
  { label: '运行环境', value: 'Vue 3 + Vite 6', state: 'OK' },
  { label: '数据库', value: 'SQLite · 本地', state: 'OK' },
  { label: '存储空间', value: '38.6 GB / 100 GB', state: 'OK' },
  { label: '备用节点', value: '未连接', state: 'IDLE' },
]);

function palette() {
  const dark = config.isDark;
  return {
    text: dark ? '#888a90' : '#6b7280',
    line: dark ? '#26282d' : '#dcdce1',
    red: '#e63946',
    panel: dark ? '#131417' : '#ffffff',
    grid: dark ? '#1c1f26' : '#f4f6f9',
  };
}

function buildOption() {
  const c = palette();
  const trend = {
    backgroundColor: 'transparent',
    animation: false,
    grid: { top: 30, right: 16, bottom: 26, left: 44 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: c.panel,
      borderColor: c.line,
      borderWidth: 1,
      textStyle: { color: c.text, fontSize: 11, fontFamily: 'monospace' },
    },
    legend: {
      top: 0,
      right: 0,
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 14,
      textStyle: { color: c.text, fontSize: 10, fontFamily: 'monospace' },
      data: ['浏览量', '访客数'],
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: trafficTrend.map((d) => d.month),
      axisLine: { lineStyle: { color: c.line } },
      axisTick: { show: false },
      axisLabel: { color: c.text, fontSize: 10, fontFamily: 'monospace' },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: c.grid, type: 'dashed' } },
      axisLabel: { color: c.text, fontSize: 10, fontFamily: 'monospace' },
    },
    series: [
      {
        name: '浏览量',
        type: 'line',
        smooth: false,
        symbol: 'rect',
        symbolSize: 5,
        data: trafficTrend.map((d) => d.views),
        lineStyle: { color: c.red, width: 2 },
        itemStyle: { color: c.red },
      },
      {
        name: '访客数',
        type: 'line',
        smooth: false,
        symbol: 'rect',
        symbolSize: 5,
        data: trafficTrend.map((d) => d.visits),
        lineStyle: { color: c.text, width: 1, opacity: 0.7 },
        itemStyle: { color: c.panel, borderColor: c.text, borderWidth: 1 },
      },
    ],
  };

  const shades = config.isDark
    ? ['#e63946', '#b92e39', '#8c232c', '#681b22', '#4a1419', '#330e11']
    : ['#e63946', '#ec5b66', '#f17b84', '#f59aa1', '#f8b8bd', '#fbd6d9'];
  const pie = {
    backgroundColor: 'transparent',
    animation: false,
    color: shades,
    tooltip: {
      backgroundColor: c.panel,
      borderColor: c.line,
      borderWidth: 1,
      textStyle: { color: c.text, fontSize: 11, fontFamily: 'monospace' },
    },
    legend: {
      bottom: 0,
      left: 'center',
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 10,
      textStyle: { color: c.text, fontSize: 10 },
    },
    series: [
      {
        type: 'pie',
        radius: ['42%', '68%'],
        center: ['50%', '44%'],
        avoidLabelOverlap: false,
        label: { show: false },
        labelLine: { show: false },
        itemStyle: { borderColor: c.panel, borderWidth: 2, borderRadius: 0 },
        data: categoryDistribution.map((d) => ({ name: d.name, value: d.value })),
      },
    ],
  };
  return { trend, pie };
}

function render() {
  const opt = buildOption();
  trendChart?.setOption(opt.trend, true);
  pieChart?.setOption(opt.pie, true);
}

onMounted(() => {
  if (trendRef.value) trendChart = echarts.init(trendRef.value);
  if (pieRef.value) pieChart = echarts.init(pieRef.value);
  render();
  window.addEventListener('resize', resize);
});

function resize() {
  trendChart?.resize();
  pieChart?.resize();
}

onBeforeUnmount(() => {
  window.removeEventListener('resize', resize);
  trendChart?.dispose();
  pieChart?.dispose();
});

watch(() => config.isDark, render);
</script>

<template>
  <div class="dash">
    <header class="dash-head">
      <div>
        <p class="dash-head__eyebrow">// CONTROL_PANEL [ ROOT ACCESS ]</p>
        <h1 class="dash-head__title">控制台</h1>
        <p class="dash-head__desc">站点运行概览与快捷操作 · {{ today }} / {{ weekday }}</p>
      </div>
      <div class="dash-head__right">
        <span class="dash-head__badge"><i /> ALL SYSTEMS NOMINAL</span>
        <span class="dash-head__time">UPTIME 99.98%</span>
      </div>
    </header>

    <!-- 指标 -->
    <div class="dash-metrics">
      <article v-for="(m, i) in adminStats" :key="m.key" class="dash-metric hud-frame">
        <div class="dash-metric__top">
          <span class="dash-metric__no">[ {{ String(i + 1).padStart(2, '0') }} ]</span>
          <span class="dash-metric__icon"><AppIcon :name="m.icon" :size="16" /></span>
        </div>
        <p class="dash-metric__label">{{ m.label }}</p>
        <p class="dash-metric__value">
          {{ m.value.toLocaleString() }}<small>{{ m.unit }}</small>
        </p>
        <p class="dash-metric__delta">{{ m.delta }} <span>VS LAST MONTH</span></p>
      </article>
    </div>

    <!-- 图表 -->
    <div class="dash-charts">
      <AdminPanel title="流量趋势" en="TRAFFIC_TREND" code="// 12 MONTHS">
        <div ref="trendRef" class="dash-chart dash-chart--trend" />
      </AdminPanel>
      <AdminPanel title="分类分布" en="CATEGORY_DIST" code="// 6 TYPES">
        <div ref="pieRef" class="dash-chart dash-chart--pie" />
      </AdminPanel>
    </div>

    <!-- 动态 + 系统 -->
    <div class="dash-bottom">
      <AdminPanel title="最近动态" en="ACTIVITY_LOG" :count="String(adminActivities.length).padStart(2, '0')">
        <ol class="dash-activities">
          <li v-for="(a, i) in adminActivities" :key="a.id" class="dash-activity">
            <span class="dash-activity__no">{{ String(i + 1).padStart(2, '0') }}</span>
            <span class="dash-activity__icon"><AppIcon :name="activityIcon(a.type)" :size="13" /></span>
            <div class="dash-activity__main">
              <p class="dash-activity__action">{{ a.action }}</p>
              <p class="dash-activity__target">{{ a.target }}</p>
            </div>
            <time class="dash-activity__time">{{ a.time }}</time>
          </li>
        </ol>
      </AdminPanel>

      <AdminPanel title="系统状态" en="SYSTEM_STATUS" code="// LIVE">
        <div class="dash-system">
          <div v-for="row in systemRows" :key="row.label" class="dash-system__row">
            <span class="dash-system__label">{{ row.label }}</span>
            <span class="dash-system__value">{{ row.value }}</span>
            <span class="dash-system__state" :class="{ 'is-idle': row.state === 'IDLE' }">{{ row.state }}</span>
          </div>
          <div class="dash-system__foot">
            <span>// LAST_CHECK</span>
            <span>{{ today }} {{ new Date().toTimeString().slice(0, 5) }}</span>
          </div>
        </div>
      </AdminPanel>
    </div>
  </div>
</template>

<style scoped lang="scss">
.dash {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.dash-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--hud-line-2);

  &__eyebrow {
    margin: 0 0 6px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.1em;
    color: var(--hud-red);
  }

  &__title {
    margin: 0;
    font-size: 24px;
    font-weight: 800;
    letter-spacing: 0.04em;
    color: var(--hud-white);
  }

  &__desc {
    margin: 6px 0 0;
    font-size: 12px;
    color: var(--hud-sub);
  }

  &__right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 5px;
  }

  &__badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 8px;
    border: 1px solid var(--hud-red);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.06em;
    color: var(--hud-red);

    i {
      width: 5px;
      height: 5px;
      background: var(--hud-red);
    }
  }

  &__time {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
  }
}

.dash-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.dash-metric {
  padding: 14px;
  border: 1px solid var(--hud-line-2);
  background-color: var(--hud-panel);

  &__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-red);
  }

  &__icon {
    display: inline-flex;
    width: 28px;
    height: 28px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-red);
    color: var(--hud-red);
  }

  &__label {
    margin: 12px 0 4px;
    font-size: 11px;
    color: var(--hud-sub);
  }

  &__value {
    margin: 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 26px;
    font-weight: 700;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    color: var(--hud-white);

    small {
      margin-left: 4px;
      font-size: 11px;
      font-weight: 400;
      color: var(--hud-sub);
    }
  }

  &__delta {
    margin: 8px 0 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-red);

    span {
      margin-left: 4px;
      font-size: 8px;
      color: var(--hud-sub);
    }
  }
}

.dash-charts {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  gap: 14px;
}

.dash-chart {
  position: relative;
  z-index: 1;

  &--trend {
    height: 250px;
  }

  &--pie {
    height: 250px;
  }
}

.dash-bottom {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  gap: 14px;
}

.dash-activities {
  margin: 0;
  padding: 0;
  list-style: none;
}

.dash-activity {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 14px;
  border-bottom: 1px solid var(--hud-line);

  &:last-child {
    border-bottom: none;
  }

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
  }

  &__icon {
    display: inline-flex;
    width: 24px;
    height: 24px;
    flex: none;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-line-2);
    color: var(--hud-red);
  }

  &__main {
    min-width: 0;
    flex: 1;
  }

  &__action {
    margin: 0;
    font-size: 12px;
    font-weight: 700;
    color: var(--hud-text);
  }

  &__target {
    margin: 2px 0 0;
    overflow: hidden;
    font-size: 10px;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--hud-sub);
  }

  &__time {
    flex: none;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
  }
}

.dash-system {
  &__row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    border-bottom: 1px solid var(--hud-line);
    font-size: 11px;
  }

  &__label {
    width: 68px;
    flex: none;
    color: var(--hud-sub);
  }

  &__value {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--hud-text);
  }

  &__state {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-red);

    &.is-idle {
      color: var(--hud-sub);
    }
  }

  &__foot {
    display: flex;
    justify-content: space-between;
    padding: 12px 14px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
  }
}

@media (max-width: 1100px) {
  .dash-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dash-charts,
  .dash-bottom {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 640px) {
  .dash-head {
    align-items: flex-start;
    flex-direction: column;

    &__right {
      align-items: flex-start;
    }
  }

  .dash-metrics {
    grid-template-columns: minmax(0, 1fr);
  }

  .dash-activity__time {
    display: none;
  }
}
</style>
