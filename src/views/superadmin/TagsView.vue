<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { useSyncedRows } from '@/composables/useSyncedRows';
import { computed, reactive, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminModal from '@/components/admin/AdminModal.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { createUuid } from '@/utils';
import { syncResourceRequest } from '@/api/site';
import { loadSection } from '@/stores/siteState';
import { adminTags, type AdminTag } from '@/data/admin';

const { show } = useAdminToast();
const rows = useSyncedRows(adminTags);
const keyword = ref('');
const filtered = computed(() => rows.value.filter((r) => !keyword.value || r.name.includes(keyword.value)));

const dialogOpen = ref(false);
const editingId = ref<string | null>(null);
const form = reactive({ name: '', slug: '' });

function openCreate() {
  editingId.value = null;
  Object.assign(form, { name: '', slug: '' });
  dialogOpen.value = true;
}

function openEdit(row: AdminTag) {
  editingId.value = row.id;
  Object.assign(form, { name: row.name, slug: row.slug });
  dialogOpen.value = true;
}

function save() {
  if (!form.name.trim()) return show('标签名称不能为空');
  const payload = { name: form.name.trim(), slug: form.slug.trim() || form.name.trim().toLowerCase() };
  if (editingId.value !== null) {
    const target = rows.value.find((r) => r.id === editingId.value);
    if (target) Object.assign(target, payload);
    show('标签已更新');
  } else {
    rows.value.push({ id: createUuid(), count: 0, heat: 0, ...payload });
    show('标签已创建');
  }
  dialogOpen.value = false;
  void persist();
}

function remove(row: AdminTag) {
  rows.value = rows.value.filter((r) => r.id !== row.id);
  show('标签已删除');
  void persist();
}


async function persist() {
  try {
    const payload = rows.value.map((r) => ({ ...r }));
    await syncResourceRequest('tag', payload as Record<string, unknown>[]);
    await Promise.all([
      loadSection('site', 'tagList'),
      loadSection('site', 'articleList'),
      loadSection('admin', 'tags'),
    ]);
    show('已保存到数据库');
  } catch (error) {
    show(error instanceof Error ? error.message : '保存失败，请重试');
  }
}

useSection('admin/tags');
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// CONTENT_MODULE [ TAGS ]</p>
        <h1 class="admin-page__title">标签管理</h1>
        <p class="admin-page__desc">维护文章标签与热度索引</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ rows.length }} ] TAGS</span>
        <span>[ {{ rows.reduce((s, r) => s + r.count, 0) }} ] USES</span>
      </div>
    </header>

    <AdminPanel title="标签索引" en="TAG_INDEX" :count="filtered.length">
      <template #actions>
        <button class="admin-btn admin-btn--sm admin-btn--primary" @click="openCreate">
          <AppIcon name="ri-add-line" :size="13" /> 新建标签
        </button>
      </template>

      <div class="admin-toolbar">
        <div class="admin-toolbar__search">
          <AppIcon name="ri-search-line" :size="14" />
          <input v-model="keyword" class="admin-input" placeholder="搜索标签…" />
        </div>
      </div>

      <div class="tag-grid">
        <article v-for="tag in filtered" :key="tag.id" class="tag-card hud-frame">
          <div class="tag-card__top">
            <div class="tag-card__actions">
              <button class="admin-btn admin-btn--sm admin-btn--icon" title="编辑" @click="openEdit(tag)">
                <AppIcon name="ri-pencil-line" :size="12" />
              </button>
              <button class="admin-btn admin-btn--sm admin-btn--icon admin-btn--danger" title="删除" @click="remove(tag)">
                <AppIcon name="ri-delete-bin-line" :size="12" />
              </button>
            </div>
          </div>
          <h3 class="tag-card__name">{{ tag.name }}</h3>
          <p class="tag-card__slug">/{{ tag.slug }}</p>
          <div class="tag-card__foot">
            <span class="tag-card__count">{{ String(tag.count).padStart(2, '0') }} USES</span>
            <span class="tag-card__heat">HEAT {{ tag.heat }}</span>
          </div>
          <div class="tag-card__bar"><i :style="{ width: `${tag.heat}%` }" /></div>
        </article>
        <div v-if="filtered.length === 0" class="tag-empty">[ NO_TAGS ]</div>
      </div>
    </AdminPanel>

    <AdminModal v-model="dialogOpen" :title="editingId ? '编辑标签' : '新建标签'" en="TAG_EDITOR">
      <div class="admin-form-grid">
        <label class="admin-field">
          <span class="admin-field__label">NAME / 标签名称 <em>*</em></span>
          <input v-model="form.name" class="admin-input" placeholder="标签名称" />
        </label>
        <label class="admin-field">
          <span class="admin-field__label">SLUG / 别名</span>
          <input v-model="form.slug" class="admin-input" placeholder="留空自动生成" />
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

.tag-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 12px;
  padding: 14px;
}

.tag-card {
  padding: 12px;
  border: 1px solid var(--hud-line-2);
  background-color: var(--hud-panel);
  transition: border-color 0.15s ease;

  &:hover {
    border-color: var(--hud-red);
  }

  &__top {
    display: flex;
    align-items: center;
    justify-content: flex-end;
  }

  &__actions {
    display: flex;
    gap: 3px;
    opacity: 0;
    transition: opacity 0.15s ease;
  }

  &:hover &__actions,
  &:focus-within &__actions {
    opacity: 1;
  }

  &__name {
    margin: 10px 0 3px;
    font-size: 15px;
    font-weight: 700;
    color: var(--hud-white);
  }

  &__slug {
    margin: 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
  }

  &__foot {
    display: flex;
    justify-content: space-between;
    margin-top: 14px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
  }

  &__count {
    color: var(--hud-red);
  }

  &__bar {
    height: 3px;
    margin-top: 6px;
    background: var(--hud-line);

    i {
      display: block;
      height: 100%;
      background: var(--hud-red);
    }
  }
}

.tag-empty {
  grid-column: 1 / -1;
  padding: 40px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  text-align: center;
  color: var(--hud-sub);
}

@media (prefers-reduced-motion: reduce) {
  .tag-card,
  .tag-card__actions {
    transition: none;
  }
}
</style>
