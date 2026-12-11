<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts/core';
import { LineChart, PieChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { useSection } from '@/composables/useSection';
import { useSyncedRows } from '@/composables/useSyncedRows';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminTable from '@/components/admin/AdminTable.vue';
import AdminPager from '@/components/admin/AdminPager.vue';
import { useConfigStore } from '@/stores/config';
import { adminPaymentOrders, type AdminPaymentOrder } from '@/data/admin';

echarts.use([LineChart, PieChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

const rows = useSyncedRows(adminPaymentOrders);
const keyword = ref('');
const filter = ref<'all' | 'pending' | 'paid' | 'closed'>('all');
const page = ref(1);
const config = useConfigStore();
const pageSize = computed(() => Math.max(1, config.listPageSize || 8));

useSection('admin/payments');

const statusMap: Record<string, string> = {
  paid: '已支付',
  pending: '待支付',
  closed: '已关闭',
};
const channelMap: Record<string, string> = {
  wechat: '微信支付',
  alipay: '支付宝',
};

const paidCount = computed(() => rows.value.filter((r) => r.status === 'paid').length);
const paidAmount = computed(() => rows.value
  .filter((r) => r.status === 'paid')
  .reduce((sum, r) => sum + r.amountCent, 0));
const filtered = computed(() =>
  rows.value.filter((r) => {
    const hit = !keyword.value
      || `${r.orderNo}${r.articleTitle}${r.visitor}${r.tradeNo}`.toLowerCase().includes(keyword.value.toLowerCase());
    return filter.value === 'all' ? hit : hit && r.status === filter.value;
  })
);
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));

function yuan(cent: number) {
  return `¥${(cent / 100).toFixed(2)}`;
}

// 已支付订单按日期聚合收入（元）
const trendData = computed(() => {
  const map = new Map<string, number>();
  rows.value.filter((r) => r.status === 'paid').forEach((r) => {
    const day = String(r.paidTime || r.createTime || '').slice(0, 10);
    if (!day) return;
    map.set(day, (map.get(day) ?? 0) + r.amountCent / 100);
  });
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
});

// 已支付订单按渠道聚合数量
const channelData = computed(() => {
  const map = new Map<string, number>();
  rows.value.filter((r) => r.status === 'paid').forEach((r) => {
    const name = channelMap[r.channel] || r.channel || '其他';
    map.set(name, (map.get(name) ?? 0) + 1);
  });
  return [...map.entries()].map(([name, value]) => ({ name, value }));
});

const trendRef = ref<HTMLElement | null>(null);
const channelRef = ref<HTMLElement | null>(null);
let trendChart: echarts.ECharts | null = null;
let channelChart: echarts.ECharts | null = null;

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
    grid: { top: 30, right: 16, bottom: 26, left: 52 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: c.panel,
      borderColor: c.line,
      borderWidth: 1,
      textStyle: { color: c.text, fontSize: 11, fontFamily: 'monospace' },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: trendData.value.map(([d]) => d.slice(5)),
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
        name: '收入',
        type: 'line',
        step: 'end',
        symbol: 'rect',
        symbolSize: 5,
        data: trendData.value.map(([, v]) => Number(v.toFixed(2))),
        lineStyle: { color: c.red, width: 2 },
        itemStyle: { color: c.red },
        areaStyle: { color: c.red, opacity: 0.08 },
      },
    ],
  };

  const shades = config.isDark ? ['#e63946', '#8c232c'] : ['#e63946', '#f17b84'];
  const channel = {
    backgroundColor: 'transparent',
    animation: false,
    color: shades,
    tooltip: {
      trigger: 'item',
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
        data: channelData.value,
      },
    ],
  };
  return { trend, channel };
}

function render() {
  const opt = buildOption();
  trendChart?.setOption(opt.trend, true);
  channelChart?.setOption(opt.channel, true);
}

function resize() {
  trendChart?.resize();
  channelChart?.resize();
}

onMounted(() => {
  if (trendRef.value) trendChart = echarts.init(trendRef.value);
  if (channelRef.value) channelChart = echarts.init(channelRef.value);
  render();
  window.addEventListener('resize', resize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', resize);
  trendChart?.dispose();
  channelChart?.dispose();
});

watch([() => config.isDark, trendData, channelData], render, { deep: true });
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// PAYMENT_MODULE [ ORDERS ]</p>
        <h1 class="admin-page__title">支付订单</h1>
        <p class="admin-page__desc">付费资源购买订单与支付状态</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ rows.length }} ] TOTAL</span>
        <span>[ {{ paidCount }} ] PAID</span>
        <span>{{ yuan(paidAmount) }} REVENUE</span>
      </div>
    </header>

    <div class="payment-charts">
      <AdminPanel title="收入趋势" en="REVENUE_TREND" :code="`// ${trendData.length} DAYS`">
        <div ref="trendRef" class="payment-chart payment-chart--trend" />
      </AdminPanel>
      <AdminPanel title="渠道分布" en="CHANNEL_DIST" :code="`// ${channelData.length} TYPES`">
        <div ref="channelRef" class="payment-chart payment-chart--channel" />
      </AdminPanel>
    </div>

    <AdminPanel title="订单列表" en="PAYMENT_ORDERS" :count="filtered.length">
      <div class="admin-toolbar">
        <div class="admin-toolbar__search">
          <AppIcon name="ri-search-line" :size="14" />
          <input v-model="keyword" class="admin-input" placeholder="搜索订单号、文章、访客或交易号…" @input="page = 1" />
        </div>
        <select v-model="filter" class="admin-select admin-select--inline" @change="page = 1">
          <option value="all">全部状态</option>
          <option value="paid">已支付</option>
          <option value="pending">待支付</option>
          <option value="closed">已关闭</option>
        </select>
      </div>

      <AdminTable
        :rows="paged"
        :row-key="'id'"
        :columns="[
          { key: 'orderNo', label: '订单号', width: '180px' },
          { key: 'article', label: '文章', width: '180px' },
          { key: 'visitor', label: '访客', width: '120px' },
          { key: 'amount', label: '金额', width: '90px' },
          { key: 'channel', label: '渠道', width: '90px' },
          { key: 'status', label: '状态', width: '90px' },
          { key: 'tradeNo', label: '交易号', width: '160px' },
          { key: 'createTime', label: '创建时间', width: '150px' },
        ]"
      >
        <template #cell-orderNo="{ row }">
          <span class="order-no">{{ (row as AdminPaymentOrder).orderNo }}</span>
        </template>
        <template #cell-article="{ row }">
          <span :title="(row as AdminPaymentOrder).articleTitle">{{ (row as AdminPaymentOrder).articleTitle || '—' }}</span>
        </template>
        <template #cell-visitor="{ row }">
          <span>{{ (row as AdminPaymentOrder).visitor || '—' }}</span>
        </template>
        <template #cell-amount="{ row }">
          <span class="order-amount">{{ yuan((row as AdminPaymentOrder).amountCent) }}</span>
        </template>
        <template #cell-channel="{ row }">
          <span>{{ channelMap[(row as AdminPaymentOrder).channel] || (row as AdminPaymentOrder).channel }}</span>
        </template>
        <template #cell-status="{ row }">
          <span class="order-status" :class="`is-${(row as AdminPaymentOrder).status}`">
            {{ statusMap[(row as AdminPaymentOrder).status] || (row as AdminPaymentOrder).status }}
          </span>
        </template>
        <template #cell-tradeNo="{ row }">
          <span :title="(row as AdminPaymentOrder).tradeNo">{{ (row as AdminPaymentOrder).tradeNo || '—' }}</span>
        </template>
        <template #cell-createTime="{ row }">
          <span>{{ (row as AdminPaymentOrder).createTime }}</span>
        </template>
      </AdminTable>

      <AdminPager v-model="page" :total="filtered.length" :page-size="pageSize" />
    </AdminPanel>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

.payment-charts {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  gap: 14px;
  margin-bottom: 14px;
}

.payment-chart {
  position: relative;
  z-index: 1;

  &--trend,
  &--channel {
    height: 250px;
  }
}

.order-no {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  color: var(--hud-text);
}

.order-amount {
  font-family: 'SFMono-Regular', Consolas, monospace;
  color: var(--hud-red);
}

.order-status {
  padding: 1px 6px;
  border: 1px solid var(--hud-line-2);
  font-size: 11px;
  color: var(--hud-sub);

  &.is-paid {
    border-color: var(--hud-red);
    color: var(--hud-red);
  }
}
</style>
