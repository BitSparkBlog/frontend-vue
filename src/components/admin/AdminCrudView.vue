<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminModal from '@/components/admin/AdminModal.vue';
import { useAdminToast } from '@/composables/useAdminToast';

interface CrudColumn {
  key: string;
  label: string;
  width?: string;
  kind?: 'no' | 'num' | 'mono' | 'text' | 'truncate' | 'badge' | 'actions';
  badgeMap?: Record<string, { label: string; cls: string }>;
}
interface CrudField {
  key: string;
  label: string;
  kind?: 'text' | 'textarea' | 'number' | 'select';
  options?: { label: string; value: string }[];
  placeholder?: string;
  full?: boolean;
}

const props = withDefaults(
  defineProps<{
    eyebrow?: string;
    title?: string;
    desc?: string;
    code?: string;
    panelTitle: string;
    panelEn?: string;
    createLabel?: string;
    columns: CrudColumn[];
    fields: CrudField[];
    source: Record<string, unknown>[];
    searchKeys?: string[];
    searchPlaceholder?: string;
    /** 精简模式：不渲染页面大标题，供组合页内嵌多个管理块 */
    bare?: boolean;
  }>(),
  {
    searchKeys: () => [],
    searchPlaceholder: '搜索…',
    panelEn: 'INDEX',
    createLabel: '新建',
    bare: false,
  }
);

const { show } = useAdminToast();
const rows = ref<Record<string, unknown>[]>(props.source.map((r) => ({ ...r })));
const keyword = ref('');
const dialogOpen = ref(false);
const editingId = ref<unknown>(null);
const form = reactive<Record<string, string>>({});

const filtered = computed(() => {
  const k = keyword.value.trim().toLowerCase();
  if (!k) return rows.value;
  return rows.value.filter((r) =>
    props.searchKeys.some((key) => String(r[key] ?? '').toLowerCase().includes(k))
  );
});

function display(v: unknown): string {
  return v === undefined || v === null || v === '' ? '—' : String(v);
}
function badge(row: Record<string, unknown>, col: CrudColumn) {
  const raw = String(row[col.key] ?? '');
  return col.badgeMap?.[raw] ?? { label: raw || '—', cls: '' };
}
function openCreate() {
  editingId.value = null;
  for (const f of props.fields) {
    form[f.key] = f.kind === 'select' ? (f.options?.[0]?.value ?? '') : '';
  }
  dialogOpen.value = true;
}
function openEdit(row: Record<string, unknown>) {
  editingId.value = row.id ?? null;
  for (const f of props.fields) form[f.key] = String(row[f.key] ?? '');
  dialogOpen.value = true;
}
function save() {
  const first = props.fields[0];
  if (first && !String(form[first.key] ?? '').trim()) {
    show('首个字段不能为空');
    return;
  }
  const payload: Record<string, unknown> = {};
  for (const f of props.fields) {
    const raw = String(form[f.key] ?? '').trim();
    payload[f.key] = f.kind === 'number' ? Number(raw) || 0 : raw;
  }
  if (editingId.value !== null) {
    const target = rows.value.find((r) => r.id === editingId.value);
    if (target) Object.assign(target, payload);
    show('记录已更新');
  } else {
    rows.value.unshift({ id: Date.now(), ...payload });
    show('记录已创建');
  }
  dialogOpen.value = false;
}
function remove(row: Record<string, unknown>) {
  rows.value = rows.value.filter((r) => r !== row);
  show('记录已删除');
}
</script>

<template>
  <div :class="bare ? 'crud-bare' : 'admin-page'">
    <header v-if="!bare" class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">{{ eyebrow }}</p>
        <h1 class="admin-page__title">{{ title }}</h1>
        <p class="admin-page__desc">{{ desc }}</p>
      </div>
      <div class="admin-page__stat">
        <span v-if="code">[ {{ code }} ]</span>
        <span>[ {{ rows.length }} ] RECORDS</span>
      </div>
    </header>

    <AdminPanel :title="panelTitle" :en="panelEn" :count="filtered.length">
      <template #actions>
        <button class="admin-btn admin-btn--sm admin-btn--primary" @click="openCreate">
          <AppIcon name="ri-add-line" :size="13" /> {{ createLabel }}
        </button>
      </template>

      <div class="admin-toolbar">
        <div class="admin-toolbar__search">
          <AppIcon name="ri-search-line" :size="14" />
          <input v-model="keyword" class="admin-input" :placeholder="searchPlaceholder" />
        </div>
      </div>

      <div class="crud-table-wrap">
        <table class="crud-table">
          <thead>
            <tr>
              <th v-for="col in columns" :key="col.key" :style="{ width: col.width }">{{ col.label }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in filtered" :key="String(row.id ?? i)">
              <td
                v-for="col in columns"
                :key="col.key"
                :style="{ textAlign: col.key === 'no' || col.kind === 'num' ? 'center' : 'left' }"
              >
                <span v-if="col.key === 'no'" class="crud-num">{{ String(i + 1).padStart(2, '0') }}</span>
                <span v-else-if="col.kind === 'actions'" class="crud-actions">
                  <button class="admin-btn admin-btn--sm admin-btn--icon" title="编辑" @click="openEdit(row)">
                    <AppIcon name="ri-pencil-line" :size="13" />
                  </button>
                  <button class="admin-btn admin-btn--sm admin-btn--icon admin-btn--danger" title="删除" @click="remove(row)">
                    <AppIcon name="ri-delete-bin-line" :size="13" />
                  </button>
                </span>
                <span v-else-if="col.kind === 'badge'" class="admin-badge" :class="badge(row, col).cls">
                  {{ badge(row, col).label }}
                </span>
                <span v-else-if="col.kind === 'num'" class="crud-num">{{ display(row[col.key]) }}</span>
                <span v-else-if="col.kind === 'mono'" class="crud-mono crud-truncate">{{ display(row[col.key]) }}</span>
                <span v-else-if="col.kind === 'truncate'" class="crud-truncate">{{ display(row[col.key]) }}</span>
                <span v-else>{{ display(row[col.key]) }}</span>
              </td>
            </tr>
            <tr v-if="filtered.length === 0">
              <td :colspan="columns.length" class="crud-empty">[ NO_DATA ]</td>
            </tr>
          </tbody>
        </table>
      </div>
    </AdminPanel>

    <AdminModal v-model="dialogOpen" :title="editingId !== null ? '编辑记录' : '新建记录'" en="CRUD_EDITOR">
      <div class="admin-form-grid">
        <label
          v-for="f in fields"
          :key="f.key"
          class="admin-field"
          :class="{ 'admin-form-grid--full': f.full || f.kind === 'textarea' }"
        >
          <span class="admin-field__label">{{ f.label }}</span>
          <textarea
            v-if="f.kind === 'textarea'"
            v-model="form[f.key]"
            class="admin-textarea"
            :placeholder="f.placeholder ?? ''"
          />
          <select v-else-if="f.kind === 'select'" v-model="form[f.key]" class="admin-select">
            <option v-for="o in f.options ?? []" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
          <input
            v-else
            v-model="form[f.key]"
            class="admin-input"
            :type="f.kind === 'number' ? 'number' : 'text'"
            :placeholder="f.placeholder ?? ''"
          />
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
@import '@/styles/admin-page';

.crud-bare {
  display: flex;
  flex-direction: column;
  gap: 0;
}
.crud-table-wrap {
  width: 100%;
  overflow-x: auto;
}
.crud-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;

  thead tr {
    border-bottom: 1px solid var(--hud-line-2);
    background: var(--hud-panel-2);
  }
  th {
    padding: 10px 14px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.08em;
    white-space: nowrap;
    color: var(--hud-sub);
  }
  tbody tr {
    border-bottom: 1px solid var(--hud-line);
    &:last-child {
      border-bottom: none;
    }
    &:hover {
      background: var(--hud-panel-2);
    }
  }
  td {
    padding: 11px 14px;
    color: var(--hud-text);
    vertical-align: middle;
  }
}
.crud-empty {
  padding: 40px 14px !important;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.1em;
  text-align: center !important;
  color: var(--hud-sub) !important;
}
.crud-num {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-variant-numeric: tabular-nums;
  color: var(--hud-red);
}
.crud-mono {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  color: var(--hud-sub);
}
.crud-truncate {
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.crud-actions {
  display: flex;
  gap: 4px;
}
</style>
