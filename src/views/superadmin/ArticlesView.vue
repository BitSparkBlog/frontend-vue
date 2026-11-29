<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { useSyncedRows } from '@/composables/useSyncedRows';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminTable from '@/components/admin/AdminTable.vue';
import AdminPager from '@/components/admin/AdminPager.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { useConfigStore } from '@/stores/config';
import { deleteArticleRequest, setArticleTopRequest } from '@/api/site';
import { adminArticles, adminCategories, type AdminArticle, type PublishStatus } from '@/data/admin';

const router = useRouter();
const { show } = useAdminToast();
const rows = useSyncedRows(adminArticles);
const keyword = ref('');
const statusFilter = ref<'all' | PublishStatus>('all');
const page = ref(1);
const config = useConfigStore();
const pageSize = computed(() => Math.max(1, config.listPageSize || 8));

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
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));

const categoryOptions = computed(() => adminCategories.filter((c) => c.status === 'active').map((c) => c.name));

function openEditor(id?: string) {
  router.push(id ? { name: 'superadmin-article-edit', params: { id } } : { name: 'superadmin-article-new' });
}

async function toggleTop(row: AdminArticle) {
  const next = !row.top;
  try {
    await setArticleTopRequest(row.id, next);
    row.top = next;
    show(next ? '已置顶' : '已取消置顶');
  } catch (error) {
    show(error instanceof Error ? error.message : '置顶状态保存失败');
  }
}

async function remove(row: AdminArticle) {
  try {
    await deleteArticleRequest(row.id);
    const index = adminArticles.findIndex((item) => item.id === row.id);
    if (index >= 0) adminArticles.splice(index, 1);
    rows.value = rows.value.filter((r) => r.id !== row.id);
    show('文章已删除');
  } catch (error) {
    show(error instanceof Error ? error.message : '文章删除失败');
  }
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
        <button class="admin-btn admin-btn--sm admin-btn--primary" @click="openEditor()">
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
            <button class="admin-btn admin-btn--sm admin-btn--icon" title="编辑" @click.stop="openEditor((row as AdminArticle).id)">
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
</style>
