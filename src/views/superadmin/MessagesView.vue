<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { useSyncedRows } from '@/composables/useSyncedRows';
import { computed, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminTable from '@/components/admin/AdminTable.vue';
import AdminPager from '@/components/admin/AdminPager.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { syncResourceRequest } from '@/api/site';
import { loadSection } from '@/stores/siteState';
import { useConfigStore } from '@/stores/config';
import { adminMessages, type AdminMessage, type AuditStatus } from '@/data/admin';

const { show } = useAdminToast();
const rows = useSyncedRows(adminMessages);
const keyword = ref('');
const statusFilter = ref<'all' | AuditStatus>('all');
const page = ref(1);
const config = useConfigStore();
const pageSize = computed(() => Math.max(1, config.listPageSize || 8));

const statusMap: Record<AuditStatus, { label: string; cls: string }> = {
  approved: { label: '已通过', cls: 'admin-badge--ok' },
  pending: { label: '待审核', cls: 'admin-badge--warn' },
  spam: { label: '垃圾', cls: 'admin-badge--off' },
};

const filtered = computed(() =>
  rows.value.filter((r) => {
    const hit = !keyword.value || `${r.name}${r.content}`.toLowerCase().includes(keyword.value.toLowerCase());
    const state = statusFilter.value === 'all' || r.status === statusFilter.value;
    return hit && state;
  })
);
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));

function audit(row: AdminMessage, status: AuditStatus) {
  row.status = status;
  show(status === 'approved' ? '留言已通过' : status === 'spam' ? '已标记为垃圾' : '已转回待审核');
  void persist();
}

function remove(row: AdminMessage) {
  rows.value = rows.value.filter((r) => r.id !== row.id);
  show('留言已删除');
  void persist();
}


async function persist() {
  try {
    const payload = rows.value.map((r) => ({ ...r }));
    await syncResourceRequest('wall', payload as Record<string, unknown>[]);
    await Promise.all([loadSection('site', 'wall'), loadSection('admin', 'messages')]);
    show('已保存到数据库');
  } catch (error) {
    show(error instanceof Error ? error.message : '保存失败，请重试');
  }
}

useSection('admin/messages');
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// ENGAGEMENT_MODULE [ MESSAGES ]</p>
        <h1 class="admin-page__title">留言管理</h1>
        <p class="admin-page__desc">审核留言墙内容、维护社区氛围</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ rows.filter((r) => r.status === 'pending').length }} ] PENDING</span>
        <span>[ {{ rows.length }} ] TOTAL</span>
      </div>
    </header>

    <AdminPanel title="留言列表" en="MESSAGE_QUEUE" :count="filtered.length">
      <div class="admin-toolbar">
        <div class="admin-toolbar__search">
          <AppIcon name="ri-search-line" :size="14" />
          <input v-model="keyword" class="admin-input" placeholder="搜索昵称或留言内容…" @input="page = 1" />
        </div>
        <select v-model="statusFilter" class="admin-select admin-select--inline" @change="page = 1">
          <option value="all">全部状态</option>
          <option value="pending">待审核</option>
          <option value="approved">已通过</option>
          <option value="spam">垃圾</option>
        </select>
      </div>

      <AdminTable
        :rows="paged"
        :columns="[
          { key: 'no', label: 'NO', width: '52px' },
          { key: 'name', label: '昵称', width: '120px' },
          { key: 'content', label: '留言内容' },
          { key: 'date', label: '时间', width: '120px' },
          { key: 'status', label: '状态', width: '88px' },
          { key: 'actions', label: '操作', width: '112px' },
        ]"
      >
        <template #cell-no="{ row }">
          <span class="admin-num">{{ String(rows.indexOf(row as AdminMessage) + 1).padStart(2, '0') }}</span>
        </template>
        <template #cell-name="{ row }">
          <span class="admin-truncate" style="font-weight: 600">{{ (row as AdminMessage).name }}</span>
        </template>
        <template #cell-content="{ row }">
          <span class="admin-clamp-2 admin-mono">{{ (row as AdminMessage).content }}</span>
        </template>
        <template #cell-date="{ row }">
          <span class="admin-mono">{{ (row as AdminMessage).date }}</span>
        </template>
        <template #cell-status="{ row }">
          <span class="admin-badge" :class="statusMap[(row as AdminMessage).status].cls">
            {{ statusMap[(row as AdminMessage).status].label }}
          </span>
        </template>
        <template #cell-actions="{ row }">
          <div class="row-actions">
            <button
              v-if="(row as AdminMessage).status !== 'approved'"
              class="admin-btn admin-btn--sm admin-btn--icon"
              title="通过"
              @click="audit(row as AdminMessage, 'approved')"
            >
              <AppIcon name="ri-check-line" :size="13" />
            </button>
            <button class="admin-btn admin-btn--sm admin-btn--icon" title="垃圾" @click="audit(row as AdminMessage, 'spam')">
              <AppIcon name="ri-delete-bin-5-line" :size="13" />
            </button>
            <button class="admin-btn admin-btn--sm admin-btn--icon admin-btn--danger" title="删除" @click="remove(row as AdminMessage)">
              <AppIcon name="ri-close-line" :size="13" />
            </button>
          </div>
        </template>
      </AdminTable>

      <AdminPager v-model="page" :total="filtered.length" :page-size="pageSize" />
    </AdminPanel>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

.admin-select--inline {
  width: auto;
  min-width: 110px;
}

.row-actions {
  display: flex;
  gap: 4px;
}
</style>
