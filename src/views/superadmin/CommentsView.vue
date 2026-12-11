<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { useSyncedRows } from '@/composables/useSyncedRows';
import { computed, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminTable from '@/components/admin/AdminTable.vue';
import AdminPager from '@/components/admin/AdminPager.vue';
import AdminModal from '@/components/admin/AdminModal.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { syncResourceRequest } from '@/api/site';
import { loadSection } from '@/stores/siteState';
import { useConfigStore } from '@/stores/config';
import { adminComments, type AdminComment, type AuditStatus } from '@/data/admin';

const { show } = useAdminToast();
const rows = useSyncedRows(adminComments);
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
    const hit = !keyword.value || `${r.author}${r.content}${r.article}`.toLowerCase().includes(keyword.value.toLowerCase());
    const state = statusFilter.value === 'all' || r.status === statusFilter.value;
    return hit && state;
  })
);
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));

const detailOpen = ref(false);
const detail = ref<AdminComment | null>(null);

function openDetail(row: AdminComment) {
  detail.value = row;
  detailOpen.value = true;
}

function audit(row: AdminComment, status: AuditStatus) {
  row.status = status;
  show(status === 'approved' ? '评论已通过' : status === 'spam' ? '已标记为垃圾' : '已转回待审核');
  void persist();
}

function remove(row: AdminComment) {
  rows.value = rows.value.filter((r) => r.id !== row.id);
  detailOpen.value = false;
  show('评论已删除');
  void persist();
}


async function persist() {
  try {
    const payload = rows.value.map((r) => ({ ...r }));
    await syncResourceRequest('comment', payload as Record<string, unknown>[]);
    await Promise.all([loadSection('site', 'commentList'), loadSection('admin', 'comments')]);
    show('已保存到数据库');
  } catch (error) {
    show(error instanceof Error ? error.message : '保存失败，请重试');
  }
}

useSection('admin/comments');
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// ENGAGEMENT_MODULE [ COMMENTS ]</p>
        <h1 class="admin-page__title">评论管理</h1>
        <p class="admin-page__desc">审核评论内容、过滤垃圾信息与维护讨论秩序</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ rows.filter((r) => r.status === 'pending').length }} ] PENDING</span>
        <span>[ {{ rows.filter((r) => r.status === 'spam').length }} ] SPAM</span>
      </div>
    </header>

    <AdminPanel title="评论列表" en="COMMENT_QUEUE" :count="filtered.length">
      <div class="admin-toolbar">
        <div class="admin-toolbar__search">
          <AppIcon name="ri-search-line" :size="14" />
          <input v-model="keyword" class="admin-input" placeholder="搜索作者、内容或文章…" @input="page = 1" />
        </div>
        <select v-model="statusFilter" class="admin-select admin-select--inline" @change="page = 1">
          <option value="all">全部状态</option>
          <option value="pending">待审核</option>
          <option value="approved">已通过</option>
          <option value="spam">垃圾</option>
        </select>
        <div class="admin-toolbar__right">
          <span class="admin-mono">// REVIEW_QUEUE</span>
        </div>
      </div>

      <AdminTable
        :rows="paged"
        :row-key="'id'"
        :columns="[
          { key: 'no', label: 'NO', width: '52px' },
          { key: 'author', label: '作者', width: '110px' },
          { key: 'content', label: '评论内容' },
          { key: 'article', label: '所属文章', width: '190px' },
          { key: 'date', label: '时间', width: '120px' },
          { key: 'status', label: '状态', width: '88px' },
          { key: 'actions', label: '操作', width: '112px' },
        ]"
        @row-click="openDetail"
      >
        <template #cell-no="{ row }">
          <span class="admin-num">{{ String(rows.indexOf(row as AdminComment) + 1).padStart(2, '0') }}</span>
        </template>
        <template #cell-author="{ row }">
          <span class="admin-truncate" style="font-weight: 600">{{ (row as AdminComment).author }}</span>
        </template>
        <template #cell-content="{ row }">
          <span class="admin-clamp-2 admin-mono">{{ (row as AdminComment).content }}</span>
        </template>
        <template #cell-article="{ row }">
          <span class="admin-mono admin-truncate">{{ (row as AdminComment).article }}</span>
        </template>
        <template #cell-date="{ row }">
          <span class="admin-mono">{{ (row as AdminComment).date }}</span>
        </template>
        <template #cell-status="{ row }">
          <span class="admin-badge" :class="statusMap[(row as AdminComment).status].cls">
            {{ statusMap[(row as AdminComment).status].label }}
          </span>
        </template>
        <template #cell-actions="{ row }">
          <div class="row-actions">
            <button
              v-if="(row as AdminComment).status !== 'approved'"
              class="admin-btn admin-btn--sm admin-btn--icon"
              title="通过"
              @click.stop="audit(row as AdminComment, 'approved')"
            >
              <AppIcon name="ri-check-line" :size="13" />
            </button>
            <button class="admin-btn admin-btn--sm admin-btn--icon" title="垃圾" @click.stop="audit(row as AdminComment, 'spam')">
              <AppIcon name="ri-delete-bin-5-line" :size="13" />
            </button>
            <button class="admin-btn admin-btn--sm admin-btn--icon admin-btn--danger" title="删除" @click.stop="remove(row as AdminComment)">
              <AppIcon name="ri-close-line" :size="13" />
            </button>
          </div>
        </template>
      </AdminTable>

      <AdminPager v-model="page" :total="filtered.length" :page-size="pageSize" />
    </AdminPanel>

    <AdminModal v-model="detailOpen" title="评论详情" en="COMMENT_DETAIL" width="560px">
      <template v-if="detail">
        <div class="detail-meta">
          <span><b>作者</b> {{ detail.author }}</span>
          <span><b>时间</b> {{ detail.date }}</span>
          <span><b>IP</b> {{ detail.ip }}</span>
        </div>
        <div class="detail-article">// {{ detail.article }}</div>
        <p class="detail-content">{{ detail.content }}</p>
        <div class="detail-actions">
          <button class="admin-btn" @click="audit(detail, 'pending')">转回待审</button>
          <button class="admin-btn" @click="audit(detail, 'spam')">标记垃圾</button>
          <button v-if="detail.status !== 'approved'" class="admin-btn admin-btn--primary" @click="audit(detail, 'approved')">[ 通过 ]</button>
        </div>
      </template>
      <template #footer>
        <button class="admin-btn admin-btn--danger" @click="detail && remove(detail)">删除评论</button>
        <button class="admin-btn" @click="detailOpen = false">关闭</button>
      </template>
    </AdminModal>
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

.detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--hud-line);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  color: var(--hud-text);

  b {
    margin-right: 5px;
    font-weight: 400;
    color: var(--hud-sub);
  }
}

.detail-article {
  margin-top: 14px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  color: var(--hud-red);
}

.detail-content {
  margin: 10px 0 0;
  padding: 12px;
  border-left: 2px solid var(--hud-red);
  background: var(--hud-panel-2);
  font-size: 13px;
  line-height: 1.7;
  color: var(--hud-text);
}

.detail-actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}
</style>
