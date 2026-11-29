<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { useSyncedRows } from '@/composables/useSyncedRows';
import { computed, reactive, ref } from 'vue';
import { MdEditor } from 'md-editor-v3';
import 'md-editor-v3/lib/style.css';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminTable from '@/components/admin/AdminTable.vue';
import AdminPager from '@/components/admin/AdminPager.vue';
import AdminModal from '@/components/admin/AdminModal.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { useConfigStore } from '@/stores/config';
import { createUuid } from '@/utils';
import { adminArticles, adminCategories, type AdminArticle, type PublishStatus } from '@/data/admin';

const { show } = useAdminToast();
const config = useConfigStore();
const rows = useSyncedRows(adminArticles);
const keyword = ref('');
const statusFilter = ref<'all' | PublishStatus>('all');
const page = ref(1);
const pageSize = 8;

const statusMap: Record<PublishStatus, { label: string; cls: string }> = {
  published: { label: '已发布', cls: 'admin-badge--ok' },
  draft: { label: '草稿', cls: 'admin-badge--warn' },
  review: { label: '待审核', cls: 'admin-badge--off' },
  no_home: { label: '不上首页', cls: 'admin-badge--off' },
};

const filtered = computed(() =>
  rows.value.filter((r) => {
    const hit = !keyword.value || r.title.toLowerCase().includes(keyword.value.toLowerCase());
    const state = statusFilter.value === 'all' || r.status === statusFilter.value;
    return hit && state;
  })
);
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize));

const categoryOptions = computed(() => adminCategories.filter((c) => c.status === 'active').map((c) => c.name));

const dialogOpen = ref(false);
const editingId = ref<string | null>(null);
const form = reactive({ title: '', content: '', category: '', tags: '', status: 'published' as PublishStatus, top: false });

function openCreate() {
  editingId.value = null;
  Object.assign(form, { title: '', content: '', category: categoryOptions.value[0] ?? '', tags: '', status: 'published', top: false });
  dialogOpen.value = true;
}

function openEdit(row: AdminArticle) {
  editingId.value = row.id;
  Object.assign(form, {
    title: row.title,
    content: row.content ?? '',
    category: row.category,
    tags: row.tags.join('、'),
    status: row.status,
    top: row.top,
  });
  dialogOpen.value = true;
}

function save() {
  if (!form.title.trim()) {
    show('标题不能为空');
    return;
  }
  if (!form.category) {
    show('请先创建并启用分类');
    return;
  }
  const payload = {
    title: form.title.trim(),
    content: form.content,
    category: form.category,
    tags: form.tags.split(/[、,，]/).map((t) => t.trim()).filter(Boolean),
    status: form.status,
    top: form.top,
  };
  if (editingId.value !== null) {
    const target = rows.value.find((r) => r.id === editingId.value);
    if (target) Object.assign(target, payload);
    show('文章已更新');
  } else {
    rows.value.unshift({
      id: createUuid(),
      ...payload,
      author: 'Sam',
      views: 0,
      likes: 0,
      comments: 0,
      date: new Date().toISOString().slice(0, 10),
    });
    page.value = 1;
    show('文章已创建');
  }
  dialogOpen.value = false;
}

function toggleTop(row: AdminArticle) {
  row.top = !row.top;
  show(row.top ? '已置顶' : '已取消置顶');
}

function remove(row: AdminArticle) {
  rows.value = rows.value.filter((r) => r.id !== row.id);
  show('文章已删除');
}

useSection('admin/articles');
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// CONTENT_MODULE [ ARTICLES ]</p>
        <h1 class="admin-page__title">文章管理</h1>
        <p class="admin-page__desc">管理文章发布状态、分类与置顶顺序</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ rows.length }} ] TOTAL</span>
        <span>[ {{ rows.filter((r) => r.status === 'published').length }} ] PUBLISHED</span>
      </div>
    </header>

    <AdminPanel title="文章列表" en="ARTICLE_INDEX" :count="filtered.length">
      <template #actions>
        <button class="admin-btn admin-btn--sm admin-btn--primary" @click="openCreate">
          <AppIcon name="ri-add-line" :size="13" /> 新建文章
        </button>
      </template>

      <div class="admin-toolbar">
        <div class="admin-toolbar__search">
          <AppIcon name="ri-search-line" :size="14" />
          <input v-model="keyword" class="admin-input" placeholder="搜索文章标题…" @input="page = 1" />
        </div>
        <select v-model="statusFilter" class="admin-select admin-select--inline" @change="page = 1">
          <option value="all">全部状态</option>
          <option value="published">已发布</option>
          <option value="draft">草稿</option>
          <option value="review">待审核</option>
        </select>
        <div class="admin-toolbar__right">
          <span class="admin-mono">// SHOWING {{ paged.length }} / {{ filtered.length }}</span>
        </div>
      </div>

      <AdminTable
        :rows="paged"
        :columns="[
          { key: 'no', label: 'NO', width: '52px' },
          { key: 'title', label: '标题 / TITLE' },
          { key: 'category', label: '分类', width: '100px' },
          { key: 'status', label: '状态', width: '88px' },
          { key: 'metrics', label: '数据', width: '130px' },
          { key: 'date', label: '日期', width: '100px' },
          { key: 'actions', label: '操作', width: '128px' },
        ]"
      >
        <template #cell-no="{ row }">
          <span class="admin-num">{{ String(rows.indexOf(row as AdminArticle) + 1).padStart(2, '0') }}</span>
        </template>
        <template #cell-title="{ row }">
          <span class="article-title admin-truncate">
            <i v-if="(row as AdminArticle).top" class="article-pin">TOP</i>
            {{ (row as AdminArticle).title }}
          </span>
        </template>
        <template #cell-category="{ row }">
          <span class="admin-mono">{{ (row as AdminArticle).category }}</span>
        </template>
        <template #cell-status="{ row }">
          <span class="admin-badge" :class="statusMap[(row as AdminArticle).status].cls">
            {{ statusMap[(row as AdminArticle).status].label }}
          </span>
        </template>
        <template #cell-metrics="{ row }">
          <span class="admin-mono">
            {{ (row as AdminArticle).views }} / {{ (row as AdminArticle).likes }} / {{ (row as AdminArticle).comments }}
          </span>
        </template>
        <template #cell-date="{ row }">
          <span class="admin-mono">{{ (row as AdminArticle).date }}</span>
        </template>
        <template #cell-actions="{ row }">
          <div class="row-actions">
            <button class="admin-btn admin-btn--sm admin-btn--icon" title="编辑" @click.stop="openEdit(row as AdminArticle)">
              <AppIcon name="ri-pencil-line" :size="13" />
            </button>
            <button class="admin-btn admin-btn--sm admin-btn--icon" :title="(row as AdminArticle).top ? '取消置顶' : '置顶'" @click.stop="toggleTop(row as AdminArticle)">
              <AppIcon name="ri-pushpin-2-line" :size="13" />
            </button>
            <button class="admin-btn admin-btn--sm admin-btn--icon admin-btn--danger" title="删除" @click.stop="remove(row as AdminArticle)">
              <AppIcon name="ri-delete-bin-line" :size="13" />
            </button>
          </div>
        </template>
      </AdminTable>

      <AdminPager v-model="page" :total="filtered.length" :page-size="pageSize" />
    </AdminPanel>

    <AdminModal v-model="dialogOpen" :title="editingId ? '编辑文章' : '新建文章'" en="ARTICLE_EDITOR" width="980px">
      <div class="admin-form-grid">
        <label class="admin-field admin-form-grid--full">
          <span class="admin-field__label">TITLE / 文章标题 <em>*</em></span>
          <input v-model="form.title" class="admin-input" placeholder="输入文章标题" />
        </label>
        <label class="admin-field">
          <span class="admin-field__label">CATEGORY / 分类</span>
          <select v-model="form.category" class="admin-select">
            <option v-for="c in categoryOptions" :key="c" :value="c">{{ c }}</option>
          </select>
        </label>
        <label class="admin-field">
          <span class="admin-field__label">STATUS / 状态</span>
          <select v-model="form.status" class="admin-select">
            <option value="published">已发布</option>
            <option value="draft">草稿</option>
            <option value="review">待审核</option>
          </select>
        </label>
        <label class="admin-field admin-form-grid--full">
          <span class="admin-field__label">TAGS / 标签</span>
          <input v-model="form.tags" class="admin-input" placeholder="Vue3、工程化" />
          <span class="admin-field__hint">顿号或逗号分隔，保存时自动拆分</span>
        </label>
        <div class="admin-field admin-form-grid--full article-editor">
          <span class="admin-field__label">CONTENT / 正文（Markdown）</span>
          <MdEditor
            v-model="form.content"
            :theme="config.isDark ? 'dark' : 'light'"
            language="zh-CN"
            height="420px"
            preview-theme="github"
            class="article-editor__md"
          />
        </div>
        <label class="admin-field admin-form-grid--full admin-check">
          <input v-model="form.top" type="checkbox" />
          <span>置顶展示</span>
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

.article-title {
  display: block;
  max-width: 380px;
  font-weight: 600;
  color: var(--hud-text);
}

.article-pin {
  margin-right: 6px;
  padding: 1px 4px;
  border: 1px solid var(--hud-red);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 8px;
  font-style: normal;
  color: var(--hud-red);
}

.row-actions {
  display: flex;
  gap: 4px;
}

/* md-editor-v3 换肤：映射到 HUD token，去掉圆角与阴影 */
.article-editor {
  min-width: 0;

  &__md {
    border: 1px solid var(--hud-line-2);
  }
}

.article-editor__md {
  :deep(.md-editor) {
    --md-color: var(--hud-text);
    --md-bk-color: var(--hud-panel);
    --md-bk-color-outstand: var(--hud-panel-2);
    --md-bk-hover-color: var(--hud-panel-2);
    --md-border-color: var(--hud-line-2);
    --md-border-hover-color: var(--hud-line-2);
    --md-border-active-color: var(--hud-red);
    --md-hover-color: var(--hud-red);
    --md-scrollbar-bg-color: var(--hud-panel-2);
    --md-scrollbar-thumb-color: var(--hud-line-2);

    font-family: inherit;

    * {
      border-radius: 0 !important;
      box-shadow: none !important;
    }

    .md-editor-toolbar-wrapper,
    .md-editor-content {
      background-color: var(--hud-panel);
    }
  }
}
</style>
