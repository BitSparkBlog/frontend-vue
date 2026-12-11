<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MdEditor, NormalToolbar, allToolbar } from 'md-editor-v3';
import type { ExposeParam, ToolbarNames } from 'md-editor-v3';
import 'md-editor-v3/lib/style.css';
import { useSection } from '@/composables/useSection';
import { useAdminToast } from '@/composables/useAdminToast';
import { useConfigStore } from '@/stores/config';
import {
  aiWriteMetaRequest,
  aiWriteStreamRequest,
  createArticleRequest,
  updateArticleRequest,
  uploadArticleResourceRequest,
  uploadImageRequest,
  type AiWriteMode,
} from '@/api/site';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminModal from '@/components/admin/AdminModal.vue';
import {
  adminArticles,
  adminCategories,
  type AdminArticle,
  type ArticleResource,
  type PublishStatus,
  type ResourceMode,
} from '@/data/admin';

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
/** 移动端窄屏默认收起预览，桌面端保持双栏 */
const previewDefault = !(typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches);

const form = reactive({
  title: '',
  content: '',
  /** 本次上传的封面；留空时后端自动提取正文首图 */
  cover: '',
  seoDescription: '',
  keywords: '',
  category: '',
  tags: '',
  status: 'published' as PublishStatus,
  top: false,
  resourceMode: 'free' as ResourceMode,
  /** 资源来源：上传文件 / 填写链接 */
  resourceKind: 'file' as 'file' | 'link',
  resource: null as ArticleResource | null,
  /** 链接型：名称与地址；key 由后端按 URL 稳定派生，前端无需填写 */
  resourceLinkName: '',
  resourceLinkUrl: '',
  /** 付费资源金额（元），保存时换算为分 */
  resourcePrice: '',
});
const initialized = ref(false);
const coverUploading = ref(false);
const coverInput = ref<HTMLInputElement | null>(null);
const resourceUploading = ref(false);
const resourceInput = ref<HTMLInputElement | null>(null);
/** 付费但缺资源：文件需先上传、链接需填地址，保存时配置才会落库 */
const paidWithoutResource = computed(() => {
  if (form.resourceMode !== 'paid') return false;
  return form.resourceKind === 'link'
    ? !form.resourceLinkUrl.trim()
    : !form.resource?.key;
});
/** 从 URL 安全取域名作为默认显示名 */
function linkHostname(url: string): string {
  try {
    return new URL(url).hostname || '外部链接';
  } catch {
    return '外部链接';
  }
}

/** 当前有效资源：链接模式由表单实时派生，文件模式取上传结果 */
const activeResource = computed<ArticleResource | null>(() => {
  if (form.resourceKind === 'link') {
    const url = form.resourceLinkUrl.trim();
    if (!url) return null;
    return {
      kind: 'link',
      mode: form.resourceMode,
      key: form.resource?.kind === 'link' ? form.resource.key : '',
      name: form.resourceLinkName.trim() || linkHostname(url),
      size: 0,
      link: url,
      amountCent: 0,
      url: '',
    };
  }
  return form.resource?.kind === 'file' || !form.resource?.kind ? form.resource : null;
});

function resetForm() {
  Object.assign(form, {
    title: '',
    content: '',
    cover: '',
    seoDescription: '',
    keywords: '',
    category: categoryOptions.value[0] ?? '',
    tags: '',
    status: 'published' as PublishStatus,
    top: false,
    resourceMode: 'free' as ResourceMode,
    resourceKind: 'file' as const,
    resource: null,
    resourceLinkName: '',
    resourceLinkUrl: '',
    resourcePrice: '',
  });
}

/** 分转元：编辑回填时展示，整数分精确到两位小数 */
function centToYuan(cent: number): string {
  return cent > 0 ? (cent / 100).toFixed(2) : '';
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
        cover: article.cover ?? '',
        seoDescription: article.seoDescription ?? '',
        keywords: article.keywords ?? '',
        category: article.category,
        tags: article.tags.join('、'),
        status: article.status,
        top: article.top,
        resourceMode: article.resource?.mode ?? 'free',
        resourceKind: article.resource?.kind === 'link' ? 'link' : 'file',
        resource: article.resource ?? null,
        resourceLinkName: article.resource?.kind === 'link' ? article.resource.name : '',
        resourceLinkUrl: article.resource?.kind === 'link' ? article.resource.link ?? '' : '',
        resourcePrice: centToYuan(article.resource?.amountCent ?? 0),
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
const aiWordCount = ref(5000);
const aiStreaming = ref(false);
const aiThinking = ref(false);
const aiChars = ref(0);
const aiPhase = ref('');
let aiAbort: AbortController | null = null;

onBeforeUnmount(() => aiAbort?.abort());

function stopAi() {
  aiAbort?.abort();
}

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

/** 封面显式上传优先；未上传时由后端保存文章提取正文首图 */
async function onCoverChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  coverUploading.value = true;
  try {
    form.cover = (await uploadImageRequest('article', file)).url;
    show('封面已上传，保存文章后生效');
  } catch (error) {
    show(error instanceof Error ? error.message : '封面上传失败');
  } finally {
    coverUploading.value = false;
    input.value = '';
  }
}

/** 资源先上传拿到 key，真正归属由文章保存时的 config 决定 */
async function onResourceChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  if (file.size > 60 * 1024 * 1024) {
    show('资源文件不能超过 60MB');
    input.value = '';
    return;
  }
  resourceUploading.value = true;
  try {
    const result = await uploadArticleResourceRequest(file);
    form.resourceKind = 'file';
    form.resource = { kind: 'file', ...result, mode: form.resourceMode, amountCent: 0 };
    show('资源已上传，保存文章后生效');
  } catch (error) {
    show(error instanceof Error ? error.message : '资源上传失败');
  } finally {
    resourceUploading.value = false;
    input.value = '';
  }
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function openAi() {
  aiPrompt.value = '';
  aiMode.value = 'article';
  aiWordCount.value = 5000;
  aiOpen.value = true;
}

/** 流式写入：润色先清空正文，其余模式追加到末尾；失败且未产出时回滚原文 */
function generateAi() {
  const prompt = aiPrompt.value.trim();
  if (!prompt) {
    show('请输入写作要求');
    return;
  }
  const wordCount = Number(aiWordCount.value);
  if (!Number.isInteger(wordCount) || wordCount < 200 || wordCount > 20000) {
    show('字数需为 200 到 20000 之间的整数');
    return;
  }

  const mode = aiMode.value;
  const payload = {
    mode,
    prompt,
    title: form.title,
    content: mode === 'polish' || mode === 'continue' ? form.content : undefined,
    wordCount,
  };

  const original = form.content;
  const base = mode === 'polish' ? '' : original;
  const prefix = base && !base.endsWith('\n') ? '\n\n' : '';
  form.content = base + prefix;

  aiOpen.value = false;
  aiStreaming.value = true;
  aiThinking.value = true;
  aiChars.value = 0;
  aiPhase.value = '';
  aiAbort = new AbortController();
  const controller = aiAbort;
  let received = false;

  void aiWriteStreamRequest(payload, (chunk) => {
    if (!received) {
      received = true;
      aiThinking.value = false;
    }
    form.content += chunk;
    aiChars.value += chunk.length;
    // 编辑器跟随写入滚动到底部，让用户看到实时输出
    void nextTick(() => {
      const scroller = document.querySelector('.article-editor__md .cm-scroller');
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
    });
  }, controller.signal)
    .then(async () => {
      if (!received) throw new Error('AI 未返回流式内容，请确认上游接口支持 stream=true');
      // 正文成稿后基于全文生成元数据：标题始终优化，标签/引言/关键词仅填空
      aiPhase.value = 'META';
      let metaFilled = false;
      try {
        const meta = await aiWriteMetaRequest({
          mode: 'meta',
          prompt,
          title: form.title,
          content: form.content,
        }, controller.signal);
        if (meta.title) form.title = meta.title;
        if (!form.tags.trim() && meta.tags) form.tags = meta.tags;
        if (!form.seoDescription.trim() && meta.abstract) form.seoDescription = meta.abstract;
        if (!form.keywords.trim() && meta.keywords) form.keywords = meta.keywords;
        metaFilled = true;
      } catch {
        // 元数据生成失败不影响正文：正文已成功写入，仅提示未补全
      }
      show(metaFilled
        ? (mode === 'polish' ? '正文已润色，元数据已补全' : 'AI 内容已写入，标题/标签/引言/关键词已填充')
        : (mode === 'polish' ? '正文已润色，元数据补全失败' : 'AI 内容已写入，元数据补全失败'));
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : 'AI 生成失败';
      if (!received) {
        form.content = original;
      }
      show(message === '已停止生成' ? '已停止生成' : message);
    })
    .finally(() => {
      aiStreaming.value = false;
      aiThinking.value = false;
      aiPhase.value = '';
      aiAbort = null;
    });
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
  // 链接型必须填 http(s) 地址；文件型付费必须先上传文件
  if (form.resourceKind === 'link' && form.resourceLinkUrl.trim()) {
    try {
      const parsed = new URL(form.resourceLinkUrl.trim());
      if (!/^https?:$/.test(parsed.protocol)) throw new Error('bad protocol');
    } catch {
      show('资源链接必须是完整的 http(s) 地址');
      return;
    }
  }
  if (paidWithoutResource.value) {
    show(form.resourceKind === 'link'
      ? '付费资源请先填写链接地址，再填写金额并保存'
      : '付费资源请先上传文件，再填写金额并保存');
    return;
  }
  let amountCent = 0;
  if (form.resourceMode === 'paid') {
    const yuan = Number(form.resourcePrice);
    if (!Number.isFinite(yuan) || yuan <= 0 || yuan > 1000000) {
      show('请填写有效的付费金额（0.01 - 1000000 元）');
      return;
    }
    amountCent = Math.round(yuan * 100);
  }
  const resource = activeResource.value;
  const payload = {
    title: form.title.trim(),
    content: form.content,
    cover: form.cover.trim(),
    seoDescription: form.seoDescription.trim(),
    keywords: form.keywords.trim(),
    resource: resource ? { ...resource, mode: form.resourceMode, amountCent } : null,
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
        <div class="admin-field admin-form-grid--full article-cover">
          <span class="admin-field__label">COVER / 封面</span>
          <div class="article-cover__bar">
            <input
              ref="coverInput"
              type="file"
              accept="image/*"
              class="article-cover__file"
              @change="onCoverChange"
            />
            <button
              type="button"
              class="admin-btn article-cover__upload"
              :disabled="coverUploading"
              @click="coverInput?.click()"
            >
              {{ coverUploading ? '上传中…' : '[ 上传封面 ]' }}
            </button>
            <button
              v-if="form.cover"
              type="button"
              class="article-cover__remove"
              @click="form.cover = ''"
            >
              [ 移除封面 ]
            </button>
            <img v-if="form.cover" :src="form.cover" alt="封面预览" class="article-cover__preview" />
          </div>
          <span class="admin-field__hint">显式上传优先；留空或移除时保存文章会自动提取正文第一张图片</span>
        </div>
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
        <div class="admin-field admin-form-grid--full article-resource">
          <span class="admin-field__label">RESOURCE / 附加资源</span>
          <div class="article-resource__bar">
            <select v-model="form.resourceKind" class="admin-select article-resource__kind">
              <option value="file">上传文件</option>
              <option value="link">填写链接</option>
            </select>
            <select v-model="form.resourceMode" class="admin-select article-resource__mode">
              <option value="free">免费</option>
              <option value="paid">付费</option>
            </select>
            <template v-if="form.resourceMode === 'paid'">
              <label class="article-resource__price-label" for="resource-price">PRICE / 付费金额（元）</label>
              <input
                id="resource-price"
                v-model="form.resourcePrice"
                type="number"
                min="0.01"
                max="1000000"
                step="0.01"
                inputmode="decimal"
                class="admin-input article-resource__price-input"
                placeholder="0.00"
              />
            </template>
          </div>

          <!-- 来源一：上传文件 -->
          <template v-if="form.resourceKind === 'file'">
            <div class="article-resource__bar">
              <input
                ref="resourceInput"
                type="file"
                class="article-resource__file"
                accept=".zip,.rar,.7z,.tar,.gz,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.md,.json,.csv,.epub,.mobi,.apk,.ipa,.dmg"
                @change="onResourceChange"
              />
              <button
                type="button"
                class="admin-btn article-resource__upload"
                :disabled="resourceUploading"
                @click="resourceInput?.click()"
              >
                {{ resourceUploading ? '上传中…' : '[ 上传资源 ]' }}
              </button>
            </div>
            <div v-if="form.resource?.kind !== 'link' && form.resource" class="article-resource__item">
              <span class="article-resource__name">{{ form.resource.name }}</span>
              <span class="article-resource__size">{{ formatSize(form.resource.size) }}</span>
              <button type="button" class="article-resource__remove" @click="form.resource = null">[ 移除 ]</button>
            </div>
          </template>

          <!-- 来源二：填写链接 -->
          <template v-else>
            <div class="article-resource__links">
              <input
                v-model="form.resourceLinkName"
                class="admin-input article-resource__link-name"
                maxlength="255"
                placeholder="资源名称（选填，默认取域名）"
              />
              <input
                v-model="form.resourceLinkUrl"
                class="admin-input article-resource__link-url"
                maxlength="2000"
                inputmode="url"
                placeholder="https://pan.example.com/xxx"
              />
              <button
                type="button"
                class="article-resource__remove"
                @click="form.resourceLinkName = ''; form.resourceLinkUrl = ''"
              >
                [ 清空 ]
              </button>
            </div>
            <div v-if="form.resourceLinkUrl.trim()" class="article-resource__item">
              <span class="article-resource__name">{{ form.resourceLinkName.trim() || linkHostname(form.resourceLinkUrl.trim()) }}</span>
              <span class="article-resource__size">外部链接</span>
            </div>
          </template>

          <p v-if="paidWithoutResource" class="article-resource__warn" role="alert">
            [!] 付费资源必须先{{ form.resourceKind === 'link' ? '填写链接地址' : '上传文件' }}：仅填金额不填资源，付费配置不会被保存
          </p>
          <span class="admin-field__hint">
            {{ form.resourceKind === 'link'
              ? '填写 http(s) 链接；付费链接在访客购买成功后才会下发真实地址'
              : '最多 60MB；付费资源需设置金额，购买并支付成功后访客方可下载' }}
          </span>
        </div>
        <div class="admin-field admin-form-grid--full article-editor">
          <span class="admin-field__label">CONTENT / 正文（Markdown）</span>
          <div v-if="aiStreaming" class="ai-stream" role="status" aria-live="polite">
            <span class="ai-stream__label">
              {{ aiPhase === 'META' ? 'AI 正在填充标题 / 标签 / 引言 / 关键词' : aiThinking ? 'AI 正在思考中' : 'AI 正在写入' }}
            </span>
            <span v-if="aiThinking" class="ai-stream__caret" aria-hidden="true" />
            <span v-else-if="aiPhase !== 'META'" class="ai-stream__chars">{{ aiChars }} / {{ aiWordCount }} CHARS</span>
            <button class="ai-stream__stop" type="button" @click="stopAi">[ 停止生成 ]</button>
          </div>
          <MdEditor
            ref="editorRef"
            v-model="form.content"
            :theme="config.isDark ? 'dark' : 'light'"
            language="zh-CN"
            height="560px"
            preview-theme="github"
            :preview="previewDefault"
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
          <span class="admin-field__label">LENGTH / 目标字数</span>
          <input v-model.number="aiWordCount" class="admin-input" type="number" min="200" max="20000" step="500" />
          <span class="admin-field__hint">默认 5000 字，范围 200 ~ 20000；仅控制正文篇幅，不影响标题 / 标签 / 引言 / 关键词生成</span>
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
        <button class="admin-btn" @click="aiOpen = false">取消</button>
        <button class="admin-btn admin-btn--primary" @click="generateAi">[ 确定生成 ]</button>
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

.article-cover {
  gap: 8px;

  &__bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }

  &__file {
    display: none;
  }

  &__upload.admin-btn {
    min-height: 34px;
    flex: none;
    padding: 0 12px;
  }

  &__remove {
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--hud-red);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    cursor: pointer;
  }

  &__preview {
    width: 96px;
    height: 60px;
    border: 1px solid var(--hud-line-2);
    object-fit: cover;
  }
}

.article-resource {
  gap: 8px;

  &__bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  // 一行内所有控件等高对齐（admin-select / admin-input 默认 34px）
  &__kind,
  &__mode,
  &__price-input,
  &__link-name,
  &__link-url {
    min-height: 34px;
    flex: none;
  }

  &__kind {
    width: 110px;
  }

  &__mode {
    width: 90px;
  }

  &__links {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  &__link-name {
    width: 240px;
  }

  &__link-url {
    flex: 1;
    min-width: 220px;
  }

  // 双类选择器提高特异性，覆盖全局 .admin-btn 的 min-height: 30px
  &__upload.admin-btn {
    min-height: 34px;
    flex: none;
    padding: 0 12px;
  }

  &__file {
    display: none;
  }

  &__warn {
    margin: 0;
    padding: 6px 10px;
    border: 1px solid var(--hud-red);
    background: var(--hud-panel-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.04em;
    color: var(--hud-red);
  }

  &__price-label {
    flex: none;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }

  &__price-input {
    width: 140px;
  }

  &__item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border: 1px solid var(--hud-line-2);
    background: var(--hud-panel-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
  }

  &__name {
    overflow: hidden;
    color: var(--hud-text);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__size {
    flex: none;
    color: var(--hud-sub);
  }

  &__remove {
    margin-left: auto;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--hud-red);
    font-family: inherit;
    font-size: 11px;
    cursor: pointer;
  }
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

.ai-stream {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 30px;
  margin-bottom: 6px;
  padding: 6px 10px;
  border: 1px solid var(--hud-red);
  background: var(--hud-panel-2);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.04em;

  &__label {
    color: var(--hud-red);
  }

  /* 终端光标：steps(1) 硬切，不用淡入淡出 */
  &__caret {
    display: inline-block;
    width: 7px;
    height: 13px;
    background: var(--hud-red);
    animation: ai-caret-blink 1s steps(1, end) infinite;
  }

  &__chars {
    color: var(--hud-sub);
  }

  &__stop {
    margin-left: auto;
    padding: 2px 8px;
    border: 1px solid var(--hud-line-2);
    background: transparent;
    font-family: inherit;
    font-size: 10px;
    letter-spacing: 0.04em;
    color: var(--hud-sub);
    cursor: pointer;
    transition: border-color 0.15s ease, color 0.15s ease;

    &:hover,
    &:focus-visible {
      outline: none;
      border-color: var(--hud-red);
      color: var(--hud-red);
    }
  }
}

@keyframes ai-caret-blink {
  0%,
  49% {
    opacity: 1;
  }
  50%,
  100% {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ai-stream__caret {
    animation: none;
  }
}

.ai-prompt {
  min-height: 140px;
  resize: vertical;
}
</style>
