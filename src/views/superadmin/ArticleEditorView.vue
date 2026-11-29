<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MdEditor, NormalToolbar, allToolbar } from 'md-editor-v3';
import type { ExposeParam, ToolbarNames } from 'md-editor-v3';
import 'md-editor-v3/lib/style.css';
import { useSection } from '@/composables/useSection';
import { useAdminToast } from '@/composables/useAdminToast';
import { useConfigStore } from '@/stores/config';
import {
  aiWriteRequest,
  createArticleRequest,
  updateArticleRequest,
  uploadImageRequest,
  type AiWriteMode,
} from '@/api/site';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminModal from '@/components/admin/AdminModal.vue';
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
  seoDescription: '',
  keywords: '',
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
    seoDescription: '',
    keywords: '',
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
        seoDescription: article.seoDescription ?? '',
        keywords: article.keywords ?? '',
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

/** 工具栏：AI 自定义项 0 放在加粗左侧，隐藏 md-editor-v3 自带的 GitHub 图标 */
const toolbars = [0, ...(allToolbar as ToolbarNames[]).filter((item) => item !== 'github')];
const editorRef = ref<ExposeParam | null>(null);

const aiOpen = ref(false);
const aiMode = ref<AiWriteMode>('article');
const aiPrompt = ref('');
const aiLoading = ref(false);

/** 正文插图走后端上传：原图私有保存，访问链接时由服务端加水印 */
async function onArticleUploadImg(
  files: File[],
  callback: (urls: string[] | Array<{ url: string; alt: string; title: string }>) => void
) {
  try {
    const urls = await Promise.all(files.map(async (file) => (await uploadImageRequest('article', file)).url));
    callback(urls);
  } catch (error) {
    show(error instanceof Error ? error.message : '图片上传失败');
  }
}

function openAi() {
  aiPrompt.value = '';
  aiMode.value = 'article';
  aiOpen.value = true;
}

async function generateAi() {
  const prompt = aiPrompt.value.trim();
  if (!prompt) {
    show('请输入写作要求');
    return;
  }
  aiLoading.value = true;
  try {
    const result = await aiWriteRequest({
      mode: aiMode.value,
      prompt,
      title: form.title,
      content: aiMode.value === 'polish' || aiMode.value === 'continue' ? form.content : undefined,
    });
    const text = result.content.trim();
    if (!text) throw new Error('AI 未返回内容');
    if (aiMode.value === 'polish') {
      form.content = text;
    } else if (editorRef.value) {
      editorRef.value.insert(() => ({ targetValue: text, select: false }));
    } else {
      form.content += `${form.content ? '\n\n' : ''}${text}`;
    }
    aiOpen.value = false;
    show(aiMode.value === 'polish' ? '正文已润色' : 'AI 内容已插入编辑器');
  } catch (error) {
    show(error instanceof Error ? error.message : 'AI 生成失败');
  } finally {
    aiLoading.value = false;
  }
}

function back() {
  router.push({ name: 'superadmin-articles' });
}

async function save() {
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
    seoDescription: form.seoDescription.trim(),
    keywords: form.keywords.trim(),
    category: form.category,
    tags: form.tags.split(/[、,，]/).map((t) => t.trim()).filter(Boolean),
    status: form.status,
    top: form.top,
  };
  try {
    if (isNew.value) {
      const { article } = await createArticleRequest(payload);
      adminArticles.unshift(article);
      show('文章已创建');
    } else if (target.value) {
      const { article } = await updateArticleRequest(target.value.id, payload);
      const index = adminArticles.findIndex((item) => item.id === article.id);
      if (index >= 0) {
        adminArticles.splice(index, 1, article);
      } else {
        adminArticles.unshift(article);
      }
      show('文章已更新');
    }
  } catch (error) {
    show(error instanceof Error ? error.message : '文章保存失败');
    return;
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
        <label class="admin-field admin-form-grid--full">
          <span class="admin-field__label">SEO_DESCRIPTION / SEO 描述</span>
          <textarea
            v-model="form.seoDescription"
            class="admin-textarea"
            rows="3"
            maxlength="500"
            placeholder="留空时文章详情页自动使用文章摘要"
          />
          <span class="admin-field__hint">文章详情页 description；最多 500 字</span>
        </label>
        <label class="admin-field admin-form-grid--full">
          <span class="admin-field__label">KEYWORDS / 关键词</span>
          <input
            v-model="form.keywords"
            class="admin-input"
            maxlength="255"
            placeholder="Vue3, 前端工程化"
          />
          <span class="admin-field__hint">逗号分隔；留空时沿用站点关键词</span>
        </label>
        <div class="admin-field admin-form-grid--full article-editor">
          <span class="admin-field__label">CONTENT / 正文（Markdown）</span>
          <MdEditor
            ref="editorRef"
            v-model="form.content"
            :theme="config.isDark ? 'dark' : 'light'"
            language="zh-CN"
            height="560px"
            preview-theme="github"
            :toolbars="toolbars"
            :on-upload-img="onArticleUploadImg"
            class="article-editor__md"
          >
            <template #defToolbars>
              <NormalToolbar title="AI 编写" @click="openAi">
                <AppIcon name="ri-sparkling-2-line" :size="15" class="article-editor__ai-icon" />
              </NormalToolbar>
            </template>
          </MdEditor>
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

    <AdminModal v-model="aiOpen" title="AI 编写" en="AI_ASSIST" width="560px">
      <div class="admin-form-grid">
        <label class="admin-field admin-form-grid--full">
          <span class="admin-field__label">MODE / 写作模式</span>
          <select v-model="aiMode" class="admin-select">
            <option value="article">写完整文章</option>
            <option value="outline">生成大纲</option>
            <option value="continue">续写正文</option>
            <option value="polish">润色全文</option>
          </select>
          <span class="admin-field__hint">润色替换全文；其余模式插入编辑器光标处</span>
        </label>
        <label class="admin-field admin-form-grid--full">
          <span class="admin-field__label">PROMPT / 写作要求 <em>*</em></span>
          <textarea
            v-model="aiPrompt"
            class="admin-textarea ai-prompt"
            rows="6"
            placeholder="例如：写一篇 Vue3 响应式原理入门文章，语气专业但易懂"
          />
          <span class="admin-field__hint">结合标题生成；续写 / 润色会带上当前正文</span>
        </label>
      </div>
      <template #footer>
        <button class="admin-btn" :disabled="aiLoading" @click="aiOpen = false">取消</button>
        <button class="admin-btn admin-btn--primary" :disabled="aiLoading" @click="generateAi">
          {{ aiLoading ? '生成中…' : '[ 开始生成 ]' }}
        </button>
      </template>
    </AdminModal>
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

  &__ai-icon {
    color: var(--hud-red);
  }
}

.ai-prompt {
  min-height: 140px;
  resize: vertical;
}
</style>
