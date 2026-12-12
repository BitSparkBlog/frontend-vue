<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import CoordinatePicker from '@/components/common/CoordinatePicker.vue';
import IconPicker from '@/components/common/IconPicker.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminModal from '@/components/admin/AdminModal.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { useSyncedRows } from '@/composables/useSyncedRows';
import { uploadImageRequest } from '@/api/site';

interface CrudColumn {
  key: string;
  label: string;
  width?: string;
  kind?: 'no' | 'num' | 'mono' | 'text' | 'truncate' | 'badge' | 'actions' | 'color' | 'images';
  badgeMap?: Record<string, { label: string; cls: string }>;
}
interface CrudField {
  key: string;
  label: string;
  kind?: 'text' | 'textarea' | 'number' | 'select' | 'upload' | 'images' | 'color' | 'coordinate' | 'icon';
  options?: { label: string; value: string }[];
  placeholder?: string;
  full?: boolean;
  /** kind=upload 时的后端上传类型（需在白名单内） */
  uploadType?: string;
  /** kind=coordinate 且经纬度分列存储时，纬度字段名（key 作为经度字段） */
  latKey?: string;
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
    /** 可选持久化回调：由页面决定写哪个后端区块，未传时仅保留本地修改 */
    onPersist?: (rows: Record<string, unknown>[]) => void | Promise<void>;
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
const rows = useSyncedRows(() => props.source, (r) => ({ ...r }));
const keyword = ref('');
const dialogOpen = ref(false);
const editingId = ref<unknown>(null);
const form = reactive<Record<string, string>>({});
const uploadingKey = ref('');

async function onImageUpload(field: CrudField, event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  uploadingKey.value = field.key;
  try {
    const result = await uploadImageRequest(field.uploadType ?? field.key, file);
    form[field.key] = result.url;
    show('图片已上传');
  } catch (error) {
    show(error instanceof Error ? error.message : '图片上传失败');
  } finally {
    uploadingKey.value = '';
    input.value = '';
  }
}

function clearImage(field: CrudField) {
  form[field.key] = '';
}

/** 多图字段在表单中以 JSON 字符串暂存，保存时还原为数组写入 row */
function parseImages(raw: string): string[] {
  if (!raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

async function onImagesUpload(field: CrudField, event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  if (!files.length) return;

  uploadingKey.value = field.key;
  try {
    const urls = parseImages(form[field.key] ?? '');
    for (const file of files) {
      urls.push((await uploadImageRequest(field.uploadType ?? field.key, file)).url);
    }
    form[field.key] = JSON.stringify(urls);
    show('图片已上传');
  } catch (error) {
    show(error instanceof Error ? error.message : '图片上传失败');
  } finally {
    uploadingKey.value = '';
    input.value = '';
  }
}

function removeImage(field: CrudField, index: number) {
  const urls = parseImages(form[field.key] ?? '');
  urls.splice(index, 1);
  form[field.key] = JSON.stringify(urls);
}

function displayImages(row: Record<string, unknown>, col: CrudColumn): string {
  const urls = row[col.key];
  return Array.isArray(urls) ? `[ ${urls.length} IMG ]` : '—';
}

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

/** 把任意 CSS 颜色（含 var(--x) / rgb() / 命名色）解析成 input[type=color] 需要的 #rrggbb */
function colorToHex(value: string): string {
  const raw = value.trim();
  if (!raw) return '#e63946';
  if (/^#[0-9a-f]{6}$/i.test(raw)) return raw.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(raw)) {
    return '#' + [...raw.slice(1)].map((c) => c + c).join('').toLowerCase();
  }
  if (typeof document === 'undefined') return '#e63946';
  const probe = document.createElement('div');
  probe.style.color = raw;
  document.body.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  const match = computed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return '#e63946';
  return '#' + match.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, '0')).join('');
}
/** 颜色选择器改动同步回文本框（保留原始值写法的能力由文本框承担） */
function onColorInput(field: CrudField, event: Event) {
  form[field.key] = (event.target as HTMLInputElement).value;
}
function badge(row: Record<string, unknown>, col: CrudColumn) {
  const raw = String(row[col.key] ?? '');
  return col.badgeMap?.[raw] ?? { label: raw || '—', cls: '' };
}
function openCreate() {
  editingId.value = null;
  for (const f of props.fields) {
    form[f.key] = f.kind === 'select' ? (f.options?.[0]?.value ?? '') : '';
    if (f.latKey) form[f.latKey] = '';
  }
  dialogOpen.value = true;
}
function openEdit(row: Record<string, unknown>) {
  editingId.value = row.id ?? null;
  for (const f of props.fields) {
    form[f.key] = f.kind === 'images' ? JSON.stringify(Array.isArray(row[f.key]) ? row[f.key] : []) : String(row[f.key] ?? '');
    if (f.latKey) form[f.latKey] = String(row[f.latKey] ?? '');
  }
  dialogOpen.value = true;
}
async function persistChanges() {
  if (!props.onPersist) return;
  try {
    await props.onPersist(rows.value.map((row) => ({ ...row })));
  } catch (error) {
    show(error instanceof Error ? error.message : '保存失败，请重试');
  }
}

function save() {
  const first = props.fields[0];
  if (first && !String(form[first.key] ?? '').trim()) {
    show('首个字段不能为空');
    return;
  }
  const payload: Record<string, unknown> = {};
  const consumed = new Set<string>();
  for (const f of props.fields) {
    if (consumed.has(f.key)) continue;
    const raw = String(form[f.key] ?? '').trim();
    if (f.kind === 'images') payload[f.key] = parseImages(raw);
    else if (f.kind === 'coordinate' && f.latKey) {
      // 经纬度分离：key 为经度字段，latKey 为纬度字段，拾取组件分别写入两处
      payload[f.key] = Number(raw) || 0;
      payload[f.latKey] = Number(form[f.latKey] ?? '') || 0;
      consumed.add(f.latKey);
    } else payload[f.key] = f.kind === 'number' ? Number(raw) || 0 : raw;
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
  void persistChanges();
}
function remove(row: Record<string, unknown>) {
  rows.value = rows.value.filter((r) => r !== row);
  show('记录已删除');
  void persistChanges();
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
                <span v-else-if="col.kind === 'images'" class="crud-mono">{{ displayImages(row, col) }}</span>
                <span v-else-if="col.kind === 'color'" class="crud-color">
                  <i class="crud-color__chip" :style="{ backgroundColor: String(row[col.key] || 'transparent') }" />
                  <span class="crud-mono crud-truncate">{{ display(row[col.key]) }}</span>
                </span>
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
        <component
          v-for="f in fields"
          :key="f.key"
          :is="f.kind === 'upload' || f.kind === 'images' || f.kind === 'coordinate' || f.kind === 'icon' ? 'div' : 'label'"
          class="admin-field"
          :class="{ 'admin-form-grid--full': f.full || f.kind === 'textarea' || f.kind === 'upload' || f.kind === 'images' || f.kind === 'coordinate' || f.kind === 'icon' }"
        >
          <span class="admin-field__label">{{ f.label }}</span>
          <div v-if="f.kind === 'upload'" class="crud-upload">
            <img v-if="form[f.key]" :src="form[f.key]" alt="图片预览" class="crud-upload__preview" />
            <span v-else class="crud-upload__empty">[ NO_IMAGE ]</span>
            <label class="admin-btn admin-btn--sm crud-upload__trigger">
              <AppIcon name="ri-upload-2-line" :size="12" />
              {{ uploadingKey === f.key ? '上传中…' : '上传图片' }}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                class="crud-upload__input"
                :disabled="uploadingKey === f.key"
                @change="onImageUpload(f, $event)"
              />
            </label>
            <button
              v-if="form[f.key]"
              type="button"
              class="admin-btn admin-btn--sm"
              @click="clearImage(f)"
            >
              移除
            </button>
            <input
              v-if="form[f.key]"
              v-model="form[f.key]"
              type="text"
              class="admin-input crud-upload__url"
              placeholder="图片地址"
            />
          </div>
          <div v-else-if="f.kind === 'images'" class="crud-images">
            <div v-for="(url, i) in parseImages(form[f.key] ?? '')" :key="`${url}-${i}`" class="crud-images__item">
              <img :src="url" alt="图片预览" class="crud-images__preview" />
              <button type="button" class="admin-btn admin-btn--sm admin-btn--icon admin-btn--danger" title="移除" @click="removeImage(f, i)">
                <AppIcon name="ri-delete-bin-line" :size="12" />
              </button>
            </div>
            <label class="admin-btn admin-btn--sm crud-upload__trigger">
              <AppIcon name="ri-upload-2-line" :size="12" />
              {{ uploadingKey === f.key ? '上传中…' : '上传图片（可多选）' }}
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif"
                class="crud-upload__input"
                :disabled="uploadingKey === f.key"
                @change="onImagesUpload(f, $event)"
              />
            </label>
          </div>
          <textarea
            v-else-if="f.kind === 'textarea'"
            v-model="form[f.key]"
            class="admin-textarea"
            :placeholder="f.placeholder ?? ''"
          />
          <select v-else-if="f.kind === 'select'" v-model="form[f.key]" class="admin-select">
            <option v-for="o in f.options ?? []" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
          <div v-else-if="f.kind === 'color'" class="crud-color-field">
            <input
              class="crud-color-field__picker"
              type="color"
              :value="colorToHex(form[f.key])"
              :aria-label="`${f.label} 颜色选择器`"
              @input="onColorInput(f, $event)"
            />
            <input
              v-model="form[f.key]"
              class="admin-input"
              type="text"
              :placeholder="f.placeholder ?? 'var(--hud-red)'"
            />
          </div>
          <IconPicker
            v-else-if="f.kind === 'icon'"
            v-model="form[f.key]"
            :aria-label="`${f.label} 图标选择器`"
          />
          <CoordinatePicker
            v-else-if="f.kind === 'coordinate'"
            :model-value="f.latKey ? '' : (form[f.key] ?? '')"
            :longitude="f.latKey ? (form[f.key] ?? '') : undefined"
            :latitude="f.latKey ? (form[f.latKey] ?? '') : undefined"
            :placeholder="f.placeholder ?? ''"
            @update:model-value="form[f.key] = $event"
            @update:longitude="form[f.key] = String($event ?? '')"
            @update:latitude="f.latKey && (form[f.latKey] = String($event ?? ''))"
          />
          <input
            v-else
            v-model="form[f.key]"
            class="admin-input"
            :type="f.kind === 'number' ? 'number' : 'text'"
            :placeholder="f.placeholder ?? ''"
          />
        </component>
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

/* 上传字段：沿用后台头像上传的 HUD 硬边风格 */
.crud-upload {
  display: flex;
  min-height: 56px;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 6px;
  border: 1px solid var(--hud-line-2);

  &__preview,
  &__empty {
    flex: none;
    width: 44px;
    height: 44px;
  }

  &__preview {
    border: 1px solid var(--hud-line-2);
    object-fit: cover;
    background: var(--hud-panel-2);
  }

  &__empty {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px dashed var(--hud-line-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
  }

  &__trigger {
    position: relative;
    overflow: hidden;
    cursor: pointer;

    &:focus-within {
      border-color: var(--hud-red);
      color: var(--hud-red);
    }
  }

  &__input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  &__url {
    flex: 1;
    min-width: 180px;
  }
}

/* 多图字段：缩略图网格 + 批量上传 */
.crud-images {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 6px;
  border: 1px solid var(--hud-line-2);

  &__item {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  &__preview {
    width: 64px;
    height: 64px;
    border: 1px solid var(--hud-line-2);
    object-fit: cover;
    background: var(--hud-panel-2);
  }
}

/* 颜色字段：原生取色器 + 文本框并存，兼容 var(--token) 写法 */
.crud-color {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;

  &__chip {
    display: inline-block;
    flex-shrink: 0;
    width: 14px;
    height: 14px;
    border: 1px solid var(--hud-line-2);
  }
}

.crud-color-field {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;

  &__picker {
    flex-shrink: 0;
    width: 40px;
    height: 36px;
    padding: 2px;
    border: 1px solid var(--hud-line-2);
    border-radius: 0;
    background: var(--hud-panel-2);
    cursor: pointer;

    &::-webkit-color-swatch-wrapper {
      padding: 0;
    }
    &::-webkit-color-swatch {
      border: none;
    }
  }

  .admin-input {
    flex: 1;
    min-width: 0;
  }
}
</style>
