<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { useSyncedRows } from '@/composables/useSyncedRows';
import { computed, reactive, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminTable from '@/components/admin/AdminTable.vue';
import AdminModal from '@/components/admin/AdminModal.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { createUuid } from '@/utils';
import { syncResourceRequest } from '@/api/site';
import { loadSection } from '@/stores/siteState';
import { adminLinks, type AdminLink, type AuditStatus } from '@/data/admin';

const { show } = useAdminToast();
const rows = useSyncedRows(adminLinks);
const keyword = ref('');
const statusFilter = ref<'all' | AuditStatus>('all');

const statusMap: Record<AuditStatus, { label: string; cls: string }> = {
  approved: { label: '已通过', cls: 'admin-badge--ok' },
  pending: { label: '待审核', cls: 'admin-badge--warn' },
  spam: { label: '垃圾', cls: 'admin-badge--off' },
};

const filtered = computed(() =>
  rows.value.filter((r) => {
    const hit = !keyword.value || `${r.name}${r.url}${r.desc}`.toLowerCase().includes(keyword.value.toLowerCase());
    const state = statusFilter.value === 'all' || r.status === statusFilter.value;
    return hit && state;
  })
);

const dialogOpen = ref(false);
const editingId = ref<string | null>(null);
const form = reactive({ name: '', url: '', desc: '', status: 'pending' as AuditStatus });

function openCreate() {
  editingId.value = null;
  Object.assign(form, { name: '', url: '', desc: '', status: 'pending' });
  dialogOpen.value = true;
}

function openEdit(row: AdminLink) {
  editingId.value = row.id;
  Object.assign(form, { name: row.name, url: row.url, desc: row.desc, status: row.status });
  dialogOpen.value = true;
}

function save() {
  if (!form.name.trim() || !form.url.trim()) return show('名称与网址不能为空');
  const payload = { name: form.name.trim(), url: form.url.trim(), desc: form.desc.trim(), status: form.status };
  if (editingId.value !== null) {
    const target = rows.value.find((r) => r.id === editingId.value);
    if (target) Object.assign(target, payload);
    show('友链已更新');
  } else {
    rows.value.unshift({ id: createUuid(), ...payload, date: new Date().toISOString().slice(0, 10) });
    show('友链已创建');
  }
  dialogOpen.value = false;
  void persist();
}

function audit(row: AdminLink, status: AuditStatus) {
  row.status = status;
  show(status === 'approved' ? '友链已通过' : status === 'spam' ? '已拒绝' : '已转回待审核');
  void persist();
}

function remove(row: AdminLink) {
  rows.value = rows.value.filter((r) => r.id !== row.id);
  show('友链已删除');
  void persist();
}


async function persist() {
  try {
    const payload = rows.value.map((r) => ({ ...r }));
    await syncResourceRequest('link', payload as Record<string, unknown>[]);
    await Promise.all([loadSection('site', 'friend'), loadSection('admin', 'links')]);
    show('已保存到数据库');
  } catch (error) {
    show(error instanceof Error ? error.message : '保存失败，请重试');
  }
}

useSection('admin/links');
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// SITE_MODULE [ FRIEND_LINKS ]</p>
        <h1 class="admin-page__title">友链管理</h1>
        <p class="admin-page__desc">审核友链申请、维护外链目录</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ rows.filter((r) => r.status === 'pending').length }} ] PENDING</span>
        <span>[ {{ rows.length }} ] LINKS</span>
      </div>
    </header>

    <AdminPanel title="友链列表" en="LINK_DIRECTORY" :count="filtered.length">
      <template #actions>
        <button class="admin-btn admin-btn--sm admin-btn--primary" @click="openCreate">
          <AppIcon name="ri-add-line" :size="13" /> 添加友链
        </button>
      </template>

      <div class="admin-toolbar">
        <div class="admin-toolbar__search">
          <AppIcon name="ri-search-line" :size="14" />
          <input v-model="keyword" class="admin-input" placeholder="搜索名称、网址或描述…" />
        </div>
        <select v-model="statusFilter" class="admin-select admin-select--inline">
          <option value="all">全部状态</option>
          <option value="pending">待审核</option>
          <option value="approved">已通过</option>
          <option value="spam">垃圾</option>
        </select>
      </div>

      <AdminTable
        :rows="filtered"
        :columns="[
          { key: 'no', label: 'NO', width: '52px' },
          { key: 'name', label: '站点名称', width: '150px' },
          { key: 'url', label: '网址' },
          { key: 'desc', label: '描述', width: '190px' },
          { key: 'date', label: '申请日期', width: '100px' },
          { key: 'status', label: '状态', width: '88px' },
          { key: 'actions', label: '操作', width: '112px' },
        ]"
      >
        <template #cell-no="{ row }">
          <span class="admin-num">{{ String(rows.indexOf(row as AdminLink) + 1).padStart(2, '0') }}</span>
        </template>
        <template #cell-name="{ row }">
          <span class="admin-truncate" style="font-weight: 600">{{ (row as AdminLink).name }}</span>
        </template>
        <template #cell-url="{ row }">
          <a class="link-url admin-truncate" :href="(row as AdminLink).url" target="_blank" rel="noopener noreferrer">
            {{ (row as AdminLink).url }}
            <AppIcon name="ri-arrow-right-up-line" :size="11" />
          </a>
        </template>
        <template #cell-desc="{ row }">
          <span class="admin-mono admin-truncate">{{ (row as AdminLink).desc || '—' }}</span>
        </template>
        <template #cell-date="{ row }">
          <span class="admin-mono">{{ (row as AdminLink).date }}</span>
        </template>
        <template #cell-status="{ row }">
          <span class="admin-badge" :class="statusMap[(row as AdminLink).status].cls">
            {{ statusMap[(row as AdminLink).status].label }}
          </span>
        </template>
        <template #cell-actions="{ row }">
          <div class="row-actions">
            <button
              v-if="(row as AdminLink).status !== 'approved'"
              class="admin-btn admin-btn--sm admin-btn--icon"
              title="通过"
              @click="audit(row as AdminLink, 'approved')"
            >
              <AppIcon name="ri-check-line" :size="13" />
            </button>
            <button class="admin-btn admin-btn--sm admin-btn--icon" title="编辑" @click="openEdit(row as AdminLink)">
              <AppIcon name="ri-pencil-line" :size="13" />
            </button>
            <button class="admin-btn admin-btn--sm admin-btn--icon admin-btn--danger" title="删除" @click="remove(row as AdminLink)">
              <AppIcon name="ri-delete-bin-line" :size="13" />
            </button>
          </div>
        </template>
      </AdminTable>
    </AdminPanel>

    <AdminModal v-model="dialogOpen" :title="editingId ? '编辑友链' : '添加友链'" en="LINK_EDITOR">
      <div class="admin-form-grid">
        <label class="admin-field">
          <span class="admin-field__label">NAME / 站点名称 <em>*</em></span>
          <input v-model="form.name" class="admin-input" placeholder="站点名称" />
        </label>
        <label class="admin-field">
          <span class="admin-field__label">STATUS / 状态</span>
          <select v-model="form.status" class="admin-select">
            <option value="pending">待审核</option>
            <option value="approved">已通过</option>
            <option value="spam">垃圾</option>
          </select>
        </label>
        <label class="admin-field admin-form-grid--full">
          <span class="admin-field__label">URL / 网址 <em>*</em></span>
          <input v-model="form.url" class="admin-input" placeholder="https://" />
        </label>
        <label class="admin-field admin-form-grid--full">
          <span class="admin-field__label">DESC / 描述</span>
          <input v-model="form.desc" class="admin-input" placeholder="一句话描述" />
        </label>
      </div>
      <template #footer>
        <button class="admin-btn" @click="dialogOpen = false">取消</button>
        <button class="admin-btn admin-btn--primary" @click="save">[ 保存 ]</button>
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

.link-url {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  color: var(--hud-text);

  &:hover {
    color: var(--hud-red);
  }
}

.row-actions {
  display: flex;
  gap: 4px;
}
</style>
