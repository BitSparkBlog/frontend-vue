<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminTable from '@/components/admin/AdminTable.vue';
import AdminModal from '@/components/admin/AdminModal.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import {
  fetchAdminAccounts,
  createAccountRequest,
  updateAccountRequest,
  deleteAccountRequest,
  type AdminAccount,
  type AdminAccountPayload,
  type AdminRole,
} from '@/api/site';

const { show } = useAdminToast();
const rows = ref<AdminAccount[]>([]);
const loading = ref(false);
const loadError = ref('');
const keyword = ref('');
const dialogOpen = ref(false);
const editingId = ref<string | null>(null);
const saving = ref(false);
const form = reactive({
  username: '',
  nickname: '',
  role: 'admin' as AdminRole,
  status: 1,
  password: '',
});

const filtered = computed(() => {
  const k = keyword.value.trim().toLowerCase();
  if (!k) return rows.value;
  return rows.value.filter(
    (r) => r.username.toLowerCase().includes(k) || r.nickname.toLowerCase().includes(k)
  );
});
const activeCount = computed(() => rows.value.filter((r) => r.status === 1).length);

/** 从本地 JWT 读出当前账号 ID：前端只用于置灰自我保护按钮，真正的限制在后端 */
function currentAccountId(): string {
  try {
    const raw = localStorage.getItem('bitspark:admin-auth');
    if (!raw) return '';
    const token = (JSON.parse(raw) as { token?: string }).token ?? '';
    const base = token.split('.')[1]?.replace(/-/g, '+').replace(/_/g, '/');
    if (!base) return '';
    const padded = base + '='.repeat((4 - (base.length % 4)) % 4);
    return String((JSON.parse(atob(padded)) as { sub?: string }).sub ?? '');
  } catch {
    return '';
  }
}
const selfId = currentAccountId();

function roleLabel(role: AdminRole): string {
  return role === 'superadmin' ? '超级管理员' : role === 'editor' ? '内容编辑' : '管理员';
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '操作失败';
}

async function load() {
  loading.value = true;
  loadError.value = '';
  try {
    rows.value = (await fetchAdminAccounts()).accounts;
  } catch (error) {
    loadError.value = errorMessage(error);
  } finally {
    loading.value = false;
  }
}
onMounted(load);

function openCreate() {
  editingId.value = null;
  Object.assign(form, { username: '', nickname: '', role: 'admin', status: 1, password: '' });
  dialogOpen.value = true;
}

function openEdit(row: AdminAccount) {
  editingId.value = row.id;
  Object.assign(form, {
    username: row.username,
    nickname: row.nickname,
    role: row.role,
    status: row.status,
    password: '',
  });
  dialogOpen.value = true;
}

function payloadOf(): AdminAccountPayload {
  return {
    username: form.username.trim(),
    nickname: form.nickname.trim(),
    role: form.role,
    status: form.status,
    password: form.password,
  };
}

function replaceRow(updated: AdminAccount) {
  const index = rows.value.findIndex((r) => r.id === updated.id);
  if (index >= 0) rows.value[index] = updated;
}

async function save() {
  if (!form.username.trim()) return show('登录账号不能为空');
  if (form.password && form.password.length < 6) return show('口令至少 6 位');
  if (editingId.value === null && !form.password) return show('新建账号必须设置口令');
  if (saving.value) return;

  saving.value = true;
  try {
    const payload = payloadOf();
    if (editingId.value !== null) {
      replaceRow((await updateAccountRequest(editingId.value, payload)).account);
      show('账号已更新');
    } else {
      rows.value.push((await createAccountRequest(payload)).account);
      show('账号已创建');
    }
    dialogOpen.value = false;
  } catch (error) {
    show(errorMessage(error));
  } finally {
    saving.value = false;
  }
}

async function toggle(row: AdminAccount) {
  const status = row.status === 1 ? 0 : 1;
  try {
    replaceRow(
      (
        await updateAccountRequest(row.id, {
          username: row.username,
          nickname: row.nickname,
          role: row.role,
          status,
          password: '',
        })
      ).account
    );
    show(status === 1 ? '账号已启用' : '账号已禁用');
  } catch (error) {
    show(errorMessage(error));
  }
}

async function remove(row: AdminAccount) {
  if (!window.confirm(`确认删除账号「${row.username}」？删除后该账号将无法登录。`)) return;
  try {
    await deleteAccountRequest(row.id);
    rows.value = rows.value.filter((r) => r.id !== row.id);
    show('账号已删除');
  } catch (error) {
    show(errorMessage(error));
  }
}
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// SYSTEM_MODULE [ ACCOUNTS ]</p>
        <h1 class="admin-page__title">账号管理</h1>
        <p class="admin-page__desc">维护后台登录账号、角色与启用状态</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ rows.length }} ] ACCOUNTS</span>
        <span>[ {{ activeCount }} ] ACTIVE</span>
      </div>
    </header>

    <AdminPanel title="账号列表" en="ACCOUNT_INDEX" :count="filtered.length">
      <template #actions>
        <button class="admin-btn admin-btn--sm admin-btn--primary" @click="openCreate">
          <AppIcon name="ri-add-line" :size="13" /> 新建账号
        </button>
      </template>

      <div class="admin-toolbar">
        <div class="admin-toolbar__search">
          <AppIcon name="ri-search-line" :size="14" />
          <input v-model="keyword" class="admin-input" placeholder="搜索账号 / 昵称…" />
        </div>
      </div>

      <EmptyState
        v-if="!loading && filtered.length === 0"
        :text="loadError ? '账号数据加载失败' : '暂无后台账号'"
        :hint="loadError || '点击右上角「新建账号」创建第一个登录账号'"
      />
      <AdminTable
        v-else
        :rows="filtered"
        :columns="[
          { key: 'no', label: 'NO', width: '52px' },
          { key: 'username', label: '登录账号', width: '150px' },
          { key: 'nickname', label: '昵称', width: '130px' },
          { key: 'role', label: '角色', width: '120px' },
          { key: 'status', label: '状态', width: '88px' },
          { key: 'lastLogin', label: '最后登录', width: '170px' },
          { key: 'actions', label: '操作', width: '120px' },
        ]"
      >
        <template #cell-no="{ row }">
          <span class="admin-num">{{ String(rows.indexOf(row as AdminAccount) + 1).padStart(2, '0') }}</span>
        </template>
        <template #cell-username="{ row }">
          <span class="admin-mono">{{ (row as AdminAccount).username }}</span>
        </template>
        <template #cell-nickname="{ row }">
          <span class="admin-truncate">{{ (row as AdminAccount).nickname || '—' }}</span>
        </template>
        <template #cell-role="{ row }">
          <span class="admin-badge" :class="(row as AdminAccount).role === 'superadmin' ? 'admin-badge--ok' : ''">
            {{ roleLabel((row as AdminAccount).role) }}
          </span>
        </template>
        <template #cell-status="{ row }">
          <span class="admin-badge" :class="(row as AdminAccount).status === 1 ? 'admin-badge--ok' : 'admin-badge--off'">
            {{ (row as AdminAccount).status === 1 ? '启用' : '禁用' }}
          </span>
        </template>
        <template #cell-lastLogin="{ row }">
          <span class="admin-mono">{{ (row as AdminAccount).lastLogin || '—' }}</span>
        </template>
        <template #cell-actions="{ row }">
          <div class="row-actions">
            <button class="admin-btn admin-btn--sm admin-btn--icon" title="编辑" @click.stop="openEdit(row as AdminAccount)">
              <AppIcon name="ri-pencil-line" :size="13" />
            </button>
            <button
              class="admin-btn admin-btn--sm admin-btn--icon"
              :title="(row as AdminAccount).id === selfId ? '不能禁用当前账号' : '切换状态'"
              :disabled="(row as AdminAccount).id === selfId"
              @click.stop="toggle(row as AdminAccount)"
            >
              <AppIcon name="ri-toggle-line" :size="13" />
            </button>
            <button
              class="admin-btn admin-btn--sm admin-btn--icon admin-btn--danger"
              :title="(row as AdminAccount).id === selfId ? '不能删除当前账号' : '删除'"
              :disabled="(row as AdminAccount).id === selfId"
              @click.stop="remove(row as AdminAccount)"
            >
              <AppIcon name="ri-delete-bin-line" :size="13" />
            </button>
          </div>
        </template>
      </AdminTable>
    </AdminPanel>

    <AdminModal v-model="dialogOpen" :title="editingId ? '编辑账号' : '新建账号'" en="ACCOUNT_EDITOR">
      <div class="admin-form-grid">
        <label class="admin-field">
          <span class="admin-field__label">USERNAME / 登录账号 <em>*</em></span>
          <input v-model="form.username" class="admin-input" placeholder="唯一登录名" />
        </label>
        <label class="admin-field">
          <span class="admin-field__label">NICKNAME / 昵称</span>
          <input v-model="form.nickname" class="admin-input" placeholder="显示名称" />
        </label>
        <label class="admin-field">
          <span class="admin-field__label">ROLE / 角色</span>
          <select v-model="form.role" class="admin-select">
            <option value="superadmin">超级管理员</option>
            <option value="admin">管理员</option>
            <option value="editor">内容编辑</option>
          </select>
        </label>
        <label class="admin-field">
          <span class="admin-field__label">STATUS / 状态</span>
          <select v-model.number="form.status" class="admin-select">
            <option :value="1">启用</option>
            <option :value="0">禁用</option>
          </select>
        </label>
        <label class="admin-field admin-form-grid--full">
          <span class="admin-field__label">PASSWORD / 口令 <em v-if="!editingId">*</em></span>
          <input v-model="form.password" type="password" class="admin-input" placeholder="至少 6 位，编辑时留空表示不修改" />
        </label>
      </div>
      <template #footer>
        <button class="admin-btn" @click="dialogOpen = false">取消</button>
        <button class="admin-btn admin-btn--primary" :disabled="saving" @click="save">[ 保存 ]</button>
      </template>
    </AdminModal>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

.row-actions {
  display: flex;
  gap: 4px;
}
</style>
