<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { useSection } from '@/composables/useSection';
import { loadSection, siteData } from '@/stores/siteState';
import { adminCategories, type PublishStatus } from '@/data/admin';
import {
  aiWriteMetaRequest,
  aiWriteStreamRequest,
  createArticleRequest,
} from '@/api/site';

type BatchStatus = 'waiting' | 'writing' | 'meta' | 'saving' | 'done' | 'error' | 'cancelled';

interface BatchItem {
  id: number;
  title: string;
  status: BatchStatus;
  message: string;
  /** AI 优化后的标题，仅在与提交标题不同时填充 */
  finalTitle?: string;
  articleId?: string;
}

const DEFAULT_PROMPT = '围绕文章标题写一篇结构清晰、内容详实的中文技术博客文章。';
const MAX_TITLES = 50;
const MAX_CONCURRENCY = 10;

const router = useRouter();
const { show } = useAdminToast();
useSection('admin/categories');
useSection('admin/settings');

const aiConfigured = computed(() => siteData.admin.adminAiSettings.configured);
const categoryOptions = computed(() =>
  adminCategories.filter((cate) => cate.status === 'active').map((cate) => cate.name)
);

const form = reactive({
  titles: '',
  prompt: '',
  wordCount: 3000,
  concurrency: 2,
  category: '',
  tags: '',
  status: 'draft' as PublishStatus,
  withMeta: true,
});
watch(
  categoryOptions,
  (options) => {
    if (!form.category && options.length > 0) form.category = options[0];
  },
  { immediate: true }
);

const titles = computed(() => form.titles.split('\n').map((line) => line.trim()).filter(Boolean));
const items = ref<BatchItem[]>([]);
const running = ref(false);
const stopped = ref(false);
const doneCount = computed(() => items.value.filter((item) => item.status === 'done').length);
const failedCount = computed(
  () => items.value.filter((item) => item.status === 'error' || item.status === 'cancelled').length
);
let controller: AbortController | null = null;

onBeforeUnmount(() => controller?.abort());

function splitTags(value: string): string[] {
  return value.split(/[、,，]/).map((tag) => tag.trim()).filter(Boolean);
}

async function generateOne(item: BatchItem, signal: AbortSignal, wordCount: number) {
  const prompt = form.prompt.trim() || DEFAULT_PROMPT;
  item.status = 'writing';
  item.message = '正在生成正文';

  let content = '';
  await aiWriteStreamRequest(
    { mode: 'article', prompt, title: item.title, wordCount },
    (chunk) => {
      content += chunk;
      item.message = `${content.length} CHARS`;
    },
    signal
  );
  if (!content.trim()) throw new Error('AI 未返回正文');
  if (stopped.value) throw new Error('已停止生成');

  let articleTitle = item.title;
  let tags = splitTags(form.tags);
  let seoDescription = '';
  let keywords = '';
  if (form.withMeta) {
    item.status = 'meta';
    item.message = '正在优化标题并补全元数据';
    try {
      const meta = await aiWriteMetaRequest({ mode: 'meta', prompt, title: item.title, content }, signal);
      if (meta.title) articleTitle = meta.title;
      if (tags.length === 0) tags = splitTags(meta.tags);
      seoDescription = meta.abstract;
      keywords = meta.keywords;
    } catch {
      // 元数据失败不阻断正文落库，沿用提交的原始标题
    }
  }
  if (stopped.value) throw new Error('已停止生成');

  item.status = 'saving';
  item.message = '正在保存文章';
  const { article } = await createArticleRequest({
    title: articleTitle,
    content,
    cover: '',
    seoDescription,
    keywords,
    tags,
    category: form.category,
    status: form.status,
    top: false,
  });
  item.articleId = article.id;
  item.finalTitle = articleTitle !== item.title ? articleTitle : undefined;
  item.status = 'done';
  item.message = `已生成 ${content.length} 字`;
}

async function startBatch() {
  if (running.value) return;
  if (!aiConfigured.value) return show('请先在系统设置中配置 AI 编写密钥');

  const uniqueTitles = [...new Set(titles.value)];
  if (uniqueTitles.length === 0) return show('请至少输入一个标题');
  if (uniqueTitles.length > MAX_TITLES) return show(`单次最多提交 ${MAX_TITLES} 个标题`);
  const wordCount = Number(form.wordCount);
  if (!Number.isInteger(wordCount) || wordCount < 200 || wordCount > 20000) {
    return show('字数需为 200 到 20000 之间的整数');
  }
  const concurrency = Number(form.concurrency);
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > MAX_CONCURRENCY) {
    return show(`并发数需为 1 到 ${MAX_CONCURRENCY} 之间的整数`);
  }
  if (!form.category) return show('请选择文章分类');

  items.value = uniqueTitles.map((title, index) => ({
    id: index + 1,
    title,
    status: 'waiting' as BatchStatus,
    message: '等待中',
  }));
  running.value = true;
  stopped.value = false;
  controller = new AbortController();
  const signal = controller.signal;
  let failed = 0;

  try {
    const queue = items.value;
    let cursor = 0;
    const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
      while (!stopped.value && !signal.aborted) {
        const item: BatchItem | undefined = queue[cursor++];
        if (!item) return;
        try {
          await generateOne(item, signal, wordCount);
        } catch (error) {
          if (stopped.value || (error instanceof Error && error.message === '已停止生成')) {
            item.status = 'cancelled';
            item.message = '已停止';
          } else {
            item.status = 'error';
            item.message = error instanceof Error ? error.message : '生成失败';
            failed += 1;
          }
        }
      }
    });
    await Promise.all(workers);
    if (stopped.value) {
      for (const item of queue) {
        if (item.status === 'waiting') {
          item.status = 'cancelled';
          item.message = '已停止';
        }
      }
    }
    show(`批量撰写结束：成功 ${doneCount.value} 篇，失败 ${failed} 篇`);
  } finally {
    running.value = false;
    controller = null;
    if (doneCount.value > 0) await loadSection('admin', 'articles');
  }
}

function stopBatch() {
  if (!running.value) return;
  stopped.value = true;
  controller?.abort();
}

function editArticle(id?: string) {
  if (!id) return;
  void router.push({ name: 'superadmin-article-edit', params: { id } });
}
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// CONTENT_MODULE [ AI_WRITE ]</p>
        <h1 class="admin-page__title">AI 撰写</h1>
        <p class="admin-page__desc">批量提交文章标题，并发生成正文并保存为文章</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ titles.length }} ] TITLES</span>
        <span>[ {{ doneCount }} ] DONE</span>
      </div>
    </header>

    <AdminPanel
      title="批量撰写"
      en="BATCH_WRITE"
      :code="aiConfigured ? '// AI_READY' : '// AI_NOT_CONFIGURED'"
    >
      <div class="ai-write-grid">
        <div class="ai-write-form">
          <label class="admin-field">
            <span class="admin-field__label">TITLES / 文章标题 <em>*</em></span>
            <textarea
              v-model="form.titles"
              class="admin-textarea ai-write-titles"
              rows="10"
              :disabled="running"
              placeholder="每行一个标题，重复标题自动去重"
            />
            <span class="admin-field__hint">单次最多 {{ MAX_TITLES }} 个标题，按并发数同时生成；并发过高可能触发上游限流。</span>
          </label>

          <label class="admin-field">
            <span class="admin-field__label">PROMPT / 写作要求</span>
            <textarea
              v-model="form.prompt"
              class="admin-textarea"
              rows="3"
              :disabled="running"
              placeholder="留空则使用默认写作要求"
            />
          </label>

          <div class="ai-write-row">
            <label class="admin-field">
              <span class="admin-field__label">WORD_COUNT / 目标字数</span>
              <input
                v-model.number="form.wordCount"
                class="admin-input"
                type="number"
                min="200"
                max="20000"
                step="500"
                :disabled="running"
              />
            </label>
            <label class="admin-field">
              <span class="admin-field__label">CONCURRENCY / 并发数</span>
              <select v-model.number="form.concurrency" class="admin-select" :disabled="running">
                <option v-for="n in MAX_CONCURRENCY" :key="n" :value="n">{{ n }}</option>
              </select>
              <span class="admin-field__hint">同时进行的生成任务数，最高 {{ MAX_CONCURRENCY }}。</span>
            </label>
          </div>

          <label class="admin-field">
            <span class="admin-field__label">TAGS / 统一标签</span>
            <input
              v-model="form.tags"
              class="admin-input"
              placeholder="可选，多个标签用逗号分隔"
              :disabled="running"
            />
          </label>

          <div class="ai-write-row">
            <label class="admin-field">
              <span class="admin-field__label">CATEGORY / 文章分类</span>
              <select v-model="form.category" class="admin-select" :disabled="running">
                <option value="" disabled>请选择分类</option>
                <option v-for="category in categoryOptions" :key="category" :value="category">
                  {{ category }}
                </option>
              </select>
            </label>
            <label class="admin-field">
              <span class="admin-field__label">STATUS / 发布状态</span>
              <select v-model="form.status" class="admin-select" :disabled="running">
                <option value="draft">草稿</option>
                <option value="review">待审</option>
                <option value="published">发布</option>
              </select>
            </label>
          </div>

          <div class="ai-write-checks">
            <label class="admin-check">
              <input v-model="form.withMeta" type="checkbox" :disabled="running" />
              <span>生成后优化标题并补全标签 / 引言 / 关键词</span>
            </label>
          </div>

          <div class="ai-write-actions">
            <button
              class="admin-btn admin-btn--primary"
              type="button"
              :disabled="running || titles.length === 0"
              @click="startBatch"
            >
              <AppIcon name="ri-sparkling-2-line" :size="13" />
              {{ running ? '撰写中…' : '开始批量撰写' }}
            </button>
            <button
              v-if="running"
              class="admin-btn"
              type="button"
              @click="stopBatch"
            >
              停止
            </button>
            <button
              v-if="items.length > 0 && !running"
              class="admin-btn"
              type="button"
              @click="items = []"
            >
              清空结果
            </button>
          </div>
          <p v-if="!aiConfigured" class="ai-write-warn">尚未配置 AI 密钥，请先在「系统设置 - AI 编写」中填写。</p>
        </div>

        <div class="ai-write-progress">
          <div class="ai-write-progress__head">
            <span>BATCH QUEUE</span>
            <span>{{ doneCount }} / {{ items.length }} OK · {{ failedCount }} FAILED</span>
          </div>
          <div class="ai-write-progress__bar">
            <span :style="{ width: `${items.length ? ((doneCount + failedCount) / items.length) * 100 : 0}%` }" />
          </div>
          <ul v-if="items.length > 0" class="ai-write-list">
            <li v-for="item in items" :key="item.id" class="ai-write-item">
              <span class="admin-mono ai-write-item__no">{{ String(item.id).padStart(2, '0') }}</span>
              <div class="ai-write-item__body">
                <p
                  class="ai-write-item__title"
                  :title="item.finalTitle ? `原标题：${item.title}；优化后：${item.finalTitle}` : item.title"
                >
                  {{ item.finalTitle || item.title }}
                </p>
                <p class="admin-mono ai-write-item__message">{{ item.message }}</p>
              </div>
              <span
                class="admin-badge"
                :class="{
                  'admin-badge--ok': item.status === 'done',
                  'admin-badge--warn': ['writing', 'meta', 'saving'].includes(item.status),
                }"
              >
                {{ item.status.toUpperCase() }}
              </span>
              <button
                v-if="item.status === 'done' && item.articleId"
                class="ai-write-item__edit"
                type="button"
                title="编辑文章"
                @click="editArticle(item.articleId)"
              >
                <AppIcon name="ri-edit-line" :size="13" />
              </button>
            </li>
          </ul>
          <p v-else class="admin-mono ai-write-empty">// NO TASKS</p>
        </div>
      </div>
    </AdminPanel>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

:deep(.admin-btn) {
  cursor: pointer;
}

:deep(.admin-btn:disabled) {
  cursor: not-allowed;
}

.ai-write-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(320px, 0.85fr);
  gap: 20px;
  padding: 16px;
}

.ai-write-form,
.ai-write-progress {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 12px;
}

.ai-write-titles {
  min-height: 180px;
  resize: vertical;
}

.ai-write-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.ai-write-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
}

.ai-write-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ai-write-warn {
  margin: 0;
  color: var(--hud-red);
  font-size: 11px;
}

.ai-write-progress {
  padding-left: 20px;
  border-left: 1px solid var(--hud-line);

  &__head {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    color: var(--hud-sub);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.04em;
  }

  &__bar {
    height: 4px;
    background: var(--hud-line);

    span {
      display: block;
      height: 100%;
      background: var(--hud-red);
      transition: none;
    }
  }
}

.ai-write-list {
  display: flex;
  max-height: 460px;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.ai-write-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border: 1px solid var(--hud-line);

  &__no {
    flex: none;
    color: var(--hud-red);
    font-size: 10px;
  }

  &__body {
    min-width: 0;
    flex: 1;
  }

  &__title {
    margin: 0 0 3px;
    overflow: hidden;
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__message {
    margin: 0;
    overflow: hidden;
    color: var(--hud-sub);
    font-size: 10px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__edit {
    flex: none;
    padding: 2px;
    border: 1px solid var(--hud-line-2);
    background: transparent;
    color: var(--hud-sub);
    cursor: pointer;

    &:hover {
      border-color: var(--hud-red);
      color: var(--hud-red);
    }
  }
}

.ai-write-empty {
  color: var(--hud-sub);
  font-size: 11px;
}

@media (max-width: 900px) {
  .ai-write-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .ai-write-progress {
    padding-top: 14px;
    padding-left: 0;
    border-top: 1px solid var(--hud-line);
    border-left: 0;
  }
}

@media (max-width: 560px) {
  .ai-write-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
