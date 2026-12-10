<script setup lang="ts">
import { computed, ref } from 'vue';
import { useSection } from '@/composables/useSection';
import { useSyncedRows } from '@/composables/useSyncedRows';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminTable from '@/components/admin/AdminTable.vue';
import AdminPager from '@/components/admin/AdminPager.vue';
import { useConfigStore } from '@/stores/config';
import { adminPaymentOrders, type AdminPaymentOrder } from '@/data/admin';

const rows = useSyncedRows(adminPaymentOrders);
const keyword = ref('');
const filter = ref<'all' | 'pending' | 'paid' | 'closed'>('all');
const page = ref(1);
const config = useConfigStore();
const pageSize = computed(() => Math.max(1, config.listPageSize || 8));

useSection('admin/payments');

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

const statusMap: Record<string, string> = {
  paid: '已支付',
  pending: '待支付',
  closed: '已关闭',
};
const channelMap: Record<string, string> = {
  wechat: '微信支付',
  alipay: '支付宝',
};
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
