<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, reactive, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminTable from '@/components/admin/AdminTable.vue';
import AdminModal from '@/components/admin/AdminModal.vue';
import IconPicker from '@/components/common/IconPicker.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { adminCategories, type AdminCategory } from '@/data/admin';
import {
  createCategoryRequest, deleteCategoryRequest, updateCategoryRequest,
  uploadImageRequest, type CategoryPayload,
} from '@/api/site';

/** 分类页 Hero 背景：按主题上传，保存到分类记录，保存弹窗时随分类一起提交 */
type CateBgMode = 'light' | 'dark';
const uploadingBg = ref<CateBgMode | ''>('');
const cateBgFields: { mode: CateBgMode; label: string }[] = [
  { mode: 'light', label: 'LIGHT / 浅色 Hero 背景' },
  { mode: 'dark', label: 'DARK / 深色 Hero 背景' },
];

function bgOf(mode: CateBgMode): string {
  return mode === 'light' ? form.bgLight : form.bgDark;
}

async function onCateBgChange(mode: CateBgMode, event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  uploadingBg.value = mode;
  try {
    const result = await uploadImageRequest('cate-bg', file);
    if (mode === 'light') form.bgLight = result.url;
    else form.bgDark = result.url;
    show('背景图已上传，点击「保存」后生效');
  } catch (error) {
    show(error instanceof Error ? error.message : '背景图上传失败');
  } finally {
    uploadingBg.value = '';
    input.value = '';
  }
}

function clearCateBg(mode: CateBgMode) {
  if (mode === 'light') form.bgLight = '';
  else form.bgDark = '';
}

const { show } = useAdminToast();
const rows = adminCategories;
const keyword = ref('');
const filtered = computed(() => rows.filter((r) => !keyword.value || r.name.includes(keyword.value)));

const dialogOpen = ref(false);
const editingId = ref<string | null>(null);
const saving = ref(false);
const form = reactive({
  name: '', slug: '', icon: '', desc: '', bgLight: '', bgDark: '',
  status: 'active' as 'active' | 'hidden',
  showOnHome: true,
});

function openCreate() {
  editingId.value = null;
  Object.assign(form, {
    name: '', slug: '', icon: '', desc: '', bgLight: '', bgDark: '', status: 'active', showOnHome: true,
  });
  dialogOpen.value = true;
}

function openEdit(row: AdminCategory) {
  editingId.value = row.id;
  Object.assign(form, {
    name: row.name, slug: row.slug, icon: row.icon ?? '', desc: row.desc,
    bgLight: row.bgLight ?? '', bgDark: row.bgDark ?? '', status: row.status,
    showOnHome: row.showOnHome !== false,
  });
  dialogOpen.value = true;
}

function payloadOf(data: Pick<AdminCategory, 'name' | 'slug' | 'icon' | 'desc' | 'bgLight' | 'bgDark' | 'status' | 'showOnHome'>): CategoryPayload {
  return {
    name: data.name.trim(),
    slug: data.slug.trim() || data.name.trim().toLowerCase(),
    icon: (data.icon ?? '').trim(),
    desc: data.desc.trim(),
    bgLight: (data.bgLight ?? '').trim(),
    bgDark: (data.bgDark ?? '').trim(),
    status: data.status,
    showOnHome: data.showOnHome !== false,
  };
}

function replaceRow(updated: AdminCategory) {
  const index = rows.findIndex((r) => r.id === updated.id);
  if (index >= 0) rows[index] = updated;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '操作失败';
}

async function save() {
  if (!form.name.trim()) return show('分类名称不能为空');
  if (saving.value) return;
  saving.value = true;
  try {
    const payload = payloadOf(form);
    if (editingId.value !== null) {
      replaceRow(await updateCategoryRequest(editingId.value, payload));
      show('分类已更新');
    } else {
      rows.push(await createCategoryRequest(payload));
      show('分类已创建');
    }
    dialogOpen.value = false;
  } catch (error) {
    show(errorMessage(error));
  } finally {
    saving.value = false;
  }
}

async function toggle(row: AdminCategory) {
  const status = row.status === 'active' ? 'hidden' : 'active';
  try {
    replaceRow(await updateCategoryRequest(row.id, payloadOf({ ...row, status })));
    show(status === 'active' ? '分类已启用' : '分类已隐藏');
  } catch (error) {
    show(errorMessage(error));
  }
}

async function remove(row: AdminCategory) {
  try {
    await deleteCategoryRequest(row.id);
    const index = rows.findIndex((r) => r.id === row.id);
    if (index >= 0) rows.splice(index, 1);
    show('分类已删除');
  } catch (error) {
    show(errorMessage(error));
  }
}

useSection('admin/categories');
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// CONTENT_MODULE [ CATEGORIES ]</p>
        <h1 class="admin-page__title">分类管理</h1>
        <p class="admin-page__desc">维护文章分类、别名与展示状态</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ rows.length }} ] CATEGORIES</span>
        <span>[ {{ rows.filter((r) => r.status === 'active').length }} ] ACTIVE</span>
      </div>
    </header>

    <AdminPanel title="分类列表" en="CATEGORY_INDEX" :count="filtered.length">
      <template #actions>
        <button class="admin-btn admin-btn--sm admin-btn--primary" @click="openCreate">
          <AppIcon name="ri-add-line" :size="13" /> 新建分类
        </button>
      </template>

      <div class="admin-toolbar">
        <div class="admin-toolbar__search">
          <AppIcon name="ri-search-line" :size="14" />
          <input v-model="keyword" class="admin-input" placeholder="搜索分类名称…" />
        </div>
      </div>

      <AdminTable
        :rows="filtered"
        :columns="[
          { key: 'no', label: 'NO', width: '52px' },
          { key: 'name', label: '分类名称', width: '140px' },
          { key: 'slug', label: '别名 / SLUG', width: '130px' },
          { key: 'desc', label: '描述' },
          { key: 'count', label: '文章数', width: '90px' },
          { key: 'status', label: '状态', width: '88px' },
          { key: 'actions', label: '操作', width: '110px' },
        ]"
      >
        <template #cell-no="{ row }">
          <span class="admin-num">{{ String(rows.indexOf(row as AdminCategory) + 1).padStart(2, '0') }}</span>
        </template>
        <template #cell-name="{ row }">
          <span class="cate-name">
            <AppIcon v-if="(row as AdminCategory).icon" :name="(row as AdminCategory).icon" :size="14" />
            <span class="admin-truncate" style="font-weight: 600">{{ (row as AdminCategory).name }}</span>
          </span>
        </template>
        <template #cell-slug="{ row }">
          <span class="admin-mono">/{{ (row as AdminCategory).slug }}</span>
        </template>
        <template #cell-desc="{ row }">
          <span class="admin-mono">{{ (row as AdminCategory).desc || '—' }}</span>
        </template>
        <template #cell-count="{ row }">
          <span class="admin-num">{{ (row as AdminCategory).count }}</span>
        </template>
        <template #cell-status="{ row }">
          <span class="admin-badge" :class="(row as AdminCategory).status === 'active' ? 'admin-badge--ok' : 'admin-badge--off'">
            {{ (row as AdminCategory).status === 'active' ? '启用' : '隐藏' }}
          </span>
        </template>
        <template #cell-actions="{ row }">
          <div class="row-actions">
            <button class="admin-btn admin-btn--sm admin-btn--icon" title="编辑" @click.stop="openEdit(row as AdminCategory)">
              <AppIcon name="ri-pencil-line" :size="13" />
            </button>
            <button class="admin-btn admin-btn--sm admin-btn--icon" title="切换状态" @click.stop="toggle(row as AdminCategory)">
              <AppIcon name="ri-toggle-line" :size="13" />
            </button>
            <button class="admin-btn admin-btn--sm admin-btn--icon admin-btn--danger" title="删除" @click.stop="remove(row as AdminCategory)">
              <AppIcon name="ri-delete-bin-line" :size="13" />
            </button>
          </div>
        </template>
      </AdminTable>
    </AdminPanel>

    <AdminModal v-model="dialogOpen" :title="editingId ? '编辑分类' : '新建分类'" en="CATEGORY_EDITOR">
      <div class="admin-form-grid">
        <label class="admin-field">
          <span class="admin-field__label">NAME / 分类名称 <em>*</em></span>
          <input v-model="form.name" class="admin-input" placeholder="分类名称" />
        </label>
        <label class="admin-field">
          <span class="admin-field__label">SLUG / 别名</span>
          <input v-model="form.slug" class="admin-input" placeholder="留空自动生成" />
        </label>
        <div class="admin-field admin-form-grid--full">
          <span class="admin-field__label">ICON / 分类图标</span>
          <IconPicker v-model="form.icon" aria-label="选择分类图标" />
        </div>
        <label class="admin-field admin-form-grid--full">
          <span class="admin-field__label">DESC / 描述</span>
          <input v-model="form.desc" class="admin-input" placeholder="一句话描述" />
        </label>
        <div class="admin-field admin-form-grid--full">
          <span class="admin-field__label">HERO / 分类页背景图（slide__bg）</span>
          <div class="cate-bg-upload">
            <div v-for="item in cateBgFields" :key="item.mode" class="cate-bg-upload__item">
              <div class="cate-bg-upload__preview">
                <img v-if="bgOf(item.mode)" :src="bgOf(item.mode)" :alt="item.label" />
                <span v-else>[ NO_{{ item.mode.toUpperCase() }}_BG ]</span>
              </div>
              <div class="cate-bg-upload__meta">
                <span class="admin-field__label">{{ item.label }}</span>
                <span class="admin-field__hint">分类页顶部 Hero 背景；留空时沿用内置图</span>
                <div class="cate-bg-upload__actions">
                  <label class="admin-btn admin-btn--sm avatar-upload__trigger">
                    <AppIcon name="ri-upload-2-line" :size="12" />
                    {{ uploadingBg === item.mode ? '上传中…' : `上传${item.mode === 'light' ? '浅色' : '深色'}背景` }}
                    <input
                      class="avatar-upload__input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      :disabled="uploadingBg === item.mode"
                      @change="onCateBgChange(item.mode, $event)"
                    />
                  </label>
                  <button
                    v-if="bgOf(item.mode)"
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--danger"
                    @click="clearCateBg(item.mode)"
                  >
                    [ 移除 ]
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <label class="admin-field">
          <span class="admin-field__label">STATUS / 状态</span>
          <select v-model="form.status" class="admin-select">
            <option value="active">启用</option>
            <option value="hidden">隐藏</option>
          </select>
        </label>
        <div class="admin-field">
          <span class="admin-field__label">HOME / 首页显示</span>
          <label class="home-switch">
            <input v-model="form.showOnHome" type="checkbox" class="home-switch__input" />
            <span class="home-switch__text">{{ form.showOnHome ? 'ON / 显示' : 'OFF / 隐藏' }}</span>
          </label>
          <span class="admin-field__hint">关闭后该分类不在首页分类入口展示，分类页仍可访问</span>
        </div>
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

.cate-name {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 6px;
}

.home-switch {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;

  &__input {
    appearance: none;
    position: relative;
    width: 38px;
    height: 20px;
    margin: 0;
    border: 1px solid var(--hud-line-2);
    background: var(--hud-panel-2);
    cursor: pointer;

    &::after {
      content: '';
      position: absolute;
      top: 3px;
      left: 3px;
      width: 12px;
      height: 12px;
      background: var(--hud-sub);
      transition: transform 0.15s ease, background-color 0.15s ease;
    }

    &:checked {
      border-color: var(--hud-red);
      background: var(--hud-red);

      &::after {
        transform: translateX(18px);
        background: #fff;
      }
    }

    &:focus-visible {
      outline: 2px solid var(--hud-red);
      outline-offset: 2px;
    }
  }

  &__text {
    font-family: var(--hud-font);
    font-size: 11px;
    color: var(--hud-text);
  }
}

.cate-bg-upload {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;

  &__item {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 10px;
    padding: 8px;
    border: 1px solid var(--hud-line-2);
  }

  &__preview {
    display: inline-flex;
    flex: none;
    width: 120px;
    height: 68px;
    align-items: center;
    justify-content: center;
    border: 1px dashed var(--hud-line-2);
    background: var(--hud-panel-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
    overflow: hidden;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__meta {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 5px;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
}
</style>
