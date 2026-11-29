<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MdEditor } from 'md-editor-v3';
import 'md-editor-v3/lib/style.css';
import { useSection } from '@/composables/useSection';
import { useAdminToast } from '@/composables/useAdminToast';
import { useConfigStore } from '@/stores/config';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import { createUuid } from '@/utils';
import { adminArticles, adminCategories, type AdminArticle, type PublishStatus } from '@/data/admin';

const route = useRoute();
const router = useRouter();
const { show } = useAdminToast();
const config = useConfigStore();
const { loading, error, reload } = useSection('admin/articles');

const isNew = computed(() => route.name === 'superadmin-article-new');
const editingId = computed(() => (isNew.value ? null : String(route.params.id ?? '')));
const target = computed<AdminArticle | null>(() =>
  editingId.value ? adminArticles.find((a) => a.id === editingId.value) ?? null : null
);
const categoryOptions = computed(() => adminCategories.filter((c) => c.status === 'active').map((c) => c.name));

const form = reactive({
  title: '',
  content: '',
  category: '',
  tags: '',
  status: 'published' as PublishStatus,
  top: false,
});
const initialized = ref(false);

function resetForm() {
  Object.assign(form, {
    title: '',
    content: '',
    category: categoryOptions.value[0] ?? '',
    tags: '',
    status: 'published' as PublishStatus,
    top: false,
  });
}

/* section 是异步返回的：等数据到位再回填一次，之后不再覆盖用户输入 */
watch(
  [isNew, target, loading],
  ([newMode, article, isLoading]) => {
    if (isLoading || initialized.value) return;
    if (newMode) {
      resetForm();
      initialized.value = true;
    } else if (article) {
      Object.assign(form, {
        title: article.title,
        content: article.content ?? '',
        category: article.category,
        tags: article.tags.join('、'),
        status: article.status,
        top: article.top,
      });
      initialized.value = true;
    }
  },
  { immediate: true }
);

function back() {
  router.push({ name: 'superadmin-articles' });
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
  if (isNew.value) {
    adminArticles.unshift({
      id: createUuid(),
      ...payload,
      author: 'Sam',
      views: 0,
      likes: 0,
      comments: 0,
      date: new Date().toISOString().slice(0, 10),
    });
    show('文章已创建');
  } else if (target.value) {
    Object.assign(target.value, payload);
    show('文章已更新');
  }
  back();
}
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// CONTENT_MODULE [ ARTICLE_EDITOR ]</p>
        <h1 class="admin-page__title">{{ isNew ? '新建文章' : '编辑文章' }}</h1>
        <p class="admin-page__desc">{{ isNew ? '撰写并发布新文章' : '修改正文、状态与发布选项' }}</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ isNew ? 'NEW' : editingId }} ]</span>
        <button class="admin-btn admin-btn--sm" @click="back">
          <AppIcon name="ri-arrow-left-s-line" :size="13" /> 返回列表
        </button>
      </div>
    </header>

    <AdminPanel v-if="error" title="数据加载失败" en="LOAD_ERROR">
      <div class="editor-state">
        <span>// {{ error }}</span>
        <button class="admin-btn admin-btn--sm admin-btn--primary" @click="reload">重新加载</button>
      </div>
    </AdminPanel>
    <AdminPanel v-else-if="loading && !initialized" title="正在加载文章" en="LOADING">
      <div class="editor-state"><span>// READING ARTICLE Data…</span></div>
    </AdminPanel>
    <AdminPanel v-else-if="!isNew && !target" title="文章不存在" en="NOT_FOUND">
      <div class="editor-state">
        <span>// 找不到 ID 为 {{ editingId }} 的文章，可能已被删除</span>
        <button class="admin-btn admin-btn--sm admin-btn--primary" @click="back">返回列表</button>
      </div>
    </AdminPanel>

    <AdminPanel v-else title="文章内容" en="ARTICLE_FORM">
      <form class="admin-form-grid editor-form" @submit.prevent="save">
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
            height="560px"
            preview-theme="github"
            class="article-editor__md"
          />
        </div>
        <label class="admin-field admin-form-grid--full admin-check">
          <input v-model="form.top" type="checkbox" />
          <span>置顶展示</span>
        </label>
      </form>
      <div class="editor-foot">
        <button class="admin-btn" @click="back">取消</button>
        <button class="admin-btn admin-btn--primary" @click="save">[ 保存文章 ]</button>
      </div>
    </AdminPanel>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

.editor-form {
  padding: 18px;
}

.editor-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 14px 18px;
  border-top: 1px solid var(--hud-line-2);
}

.editor-state {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 24px 18px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  color: var(--hud-sub);
}

.article-editor {
  min-width: 0;

  &__md {
    border: 1px solid var(--hud-line-2);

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
}
</style>
