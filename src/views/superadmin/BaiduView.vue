<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminTable from '@/components/admin/AdminTable.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { useSection } from '@/composables/useSection';
import { siteData } from '@/stores/siteState';
import {
  generateBaiduSitemapRequest,
  pushBaiduRequest,
  saveBaiduSitemapRequest,
  saveBaiduTokenRequest,
  type BaiduArticle,
  type BaiduPushResult,
  type BaiduSitemapPayload,
} from '@/api/site';

const { show } = useAdminToast();
const { loading, error: loadError, reload } = useSection('admin/baidu');

const settings = computed(() => siteData.baiduSettings);
const articles = computed(() => siteData.baiduArticles);
const keyword = ref('');
const filter = ref<'all' | 'pending' | 'pushed'>('all');
const token = ref('');
const clearToken = ref(false);
const showToken = ref(false);
const savingToken = ref(false);
const pushing = ref(false);
const pushingId = ref('');
const selected = ref<string[]>([]);
const lastResult = ref<BaiduPushResult | null>(null);

const changefreqOptions: { value: BaiduSitemapPayload['changefreq']; label: string }[] = [
  { value: 'always', label: 'always / 每次访问' },
  { value: 'hourly', label: 'hourly / 每小时' },
  { value: 'daily', label: 'daily / 每天' },
  { value: 'weekly', label: 'weekly / 每周' },
  { value: 'monthly', label: 'monthly / 每月' },
  { value: 'yearly', label: 'yearly / 每年' },
  { value: 'never', label: 'never / 永不' },
];
const sitemapForm = reactive<BaiduSitemapPayload>({
  changefreq: 'weekly',
  priority: 0.8,
  includeCate: true,
  includeTag: false,
  includePages: true,
});
const savingSitemap = ref(false);
const generatingSitemap = ref(false);

watch(
  () => settings.value.sitemap,
  (value) => {
    if (!value) return;
    sitemapForm.changefreq = value.changefreq;
    sitemapForm.priority = value.priority;
    sitemapForm.includeCate = value.includeCate;
    sitemapForm.includeTag = value.includeTag;
    sitemapForm.includePages = value.includePages;
  },
  { immediate: true },
);

const sitemap = computed(() => settings.value.sitemap);
const sitemapReady = computed(() => settings.value.siteUrl !== '');
const sitemapHint = computed(() => (sitemapReady.value ? '' : '请先在系统设置中填写站点地址'));

const pushReady = computed(() => settings.value.configured && settings.value.siteUrl !== '');
const pushHint = computed(() => {
  if (!settings.value.configured) return '请先保存百度站长 Token';
  if (!settings.value.siteUrl) return '请先在系统设置中填写站点地址';
  return '';
});
const pushedCount = computed(() => articles.value.filter((item) => item.pushed).length);
const problemItems = computed(() => lastResult.value?.results.filter((item) => item.status !== 'success') ?? []);

const filtered = computed(() => {
  const key = keyword.value.trim().toLowerCase();
  return articles.value.filter((item) => {
    if (filter.value === 'pending' && item.pushed) return false;
    if (filter.value === 'pushed' && !item.pushed) return false;
    if (!key) return true;
    return item.title.toLowerCase().includes(key) || item.url.toLowerCase().includes(key);
  });
});

const selectableIds = computed(() => filtered.value.filter(canPush).map((item) => item.id));
const busy = computed(() => pushing.value || pushingId.value !== '');

function canPush(item: BaiduArticle): boolean {
  return item.status === 'published' && !item.pushed;
}

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    published: '已发布',
    draft: '草稿',
    review: '审核中',
    no_home: '不显示首页',
  };
  return labels[status] ?? status;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '操作失败';
}

function toggleSelect(id: string) {
  selected.value = selected.value.includes(id)
    ? selected.value.filter((item) => item !== id)
    : [...selected.value, id];
}

function selectAll() {
  selected.value = [...selectableIds.value];
}

function clearSelection() {
  selected.value = [];
}

async function saveToken() {
  if (!clearToken.value && !token.value.trim()) return show('请输入百度站长 Token');
  if (savingToken.value) return;

  const wasClear = clearToken.value;
  savingToken.value = true;
  try {
    const result = await saveBaiduTokenRequest({
      token: token.value.trim(),
      clearToken: wasClear,
    });
    Object.assign(siteData.baiduSettings, result.baiduSettings);
    token.value = '';
    clearToken.value = false;
    show(wasClear ? 'Token 已清除' : 'Token 已保存');
  } catch (error) {
    show(errorMessage(error));
  } finally {
    savingToken.value = false;
  }
}

async function saveSitemap() {
  if (savingSitemap.value) return;
  savingSitemap.value = true;
  try {
    const result = await saveBaiduSitemapRequest({ ...sitemapForm });
    Object.assign(siteData.baiduSettings, result.baiduSettings);
    show('Sitemap 设置已保存');
  } catch (error) {
    show(errorMessage(error));
  } finally {
    savingSitemap.value = false;
  }
}

async function generateSitemap() {
  if (!sitemapReady.value) return show(sitemapHint.value);
  if (generatingSitemap.value) return;

  generatingSitemap.value = true;
  try {
    const result = await generateBaiduSitemapRequest();
    siteData.baiduSettings.sitemap = result.baiduSettings.sitemap;
    show(`Sitemap 已生成：${result.generated.count} 个链接`);
  } catch (error) {
    show(errorMessage(error));
  } finally {
    generatingSitemap.value = false;
  }
}

function applyResult(result: BaiduPushResult) {
  siteData.baiduArticles.splice(0, siteData.baiduArticles.length, ...result.articles);
  lastResult.value = result;
  selected.value = [];
  if (result.success > 0) {
    show(`推送完成：成功 ${result.success} 篇`);
  } else if (result.skipped > 0 && result.failed === 0) {
    show('所选文章均已推送或非发布状态');
  } else {
    show('本次没有成功推送，请查看推送报告');
  }
}

async function runPush(ids: string[], force = false) {
  const result = await pushBaiduRequest({ ids, force });
  applyResult(result);
}

async function pushOne(item: BaiduArticle, force = false) {
  if (!pushReady.value) return show(pushHint.value);
  if (force && !window.confirm(`确认重新推送「${item.title}」？这会消耗百度当日推送额度。`)) return;
  if (busy.value) return;

  pushingId.value = item.id;
  try {
    await runPush([item.id], force);
  } catch (error) {
    show(errorMessage(error));
  } finally {
    pushingId.value = '';
  }
}

async function batchPush() {
  if (!pushReady.value) return show(pushHint.value);
  if (!selected.value.length || busy.value) return;
  if (!window.confirm(`确认推送选中的 ${selected.value.length} 篇文章到百度站长？`)) return;

  pushing.value = true;
  try {
    await runPush([...selected.value]);
  } catch (error) {
    show(errorMessage(error));
  } finally {
    pushing.value = false;
  }
}
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// SITE_MODULE [ BAIDU_WEBMASTER ]</p>
        <h1 class="admin-page__title">百度站长</h1>
        <p class="admin-page__desc">配置推送 Token，将文章链接提交至百度普通收录</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ articles.length }} ] ARTICLES</span>
        <span>[ {{ pushedCount }} ] PUSHED</span>
      </div>
    </header>

    <AdminPanel title="推送凭证" en="WEBMASTER_TOKEN">
      <div class="token-grid">
        <label class="admin-field">
          <span class="admin-field__label">BAIDU_TOKEN / 站长推送令牌</span>
          <div class="token-row">
            <input
              v-model="token"
              :type="showToken ? 'text' : 'password'"
              class="admin-input"
              placeholder="留空表示保持原 Token 不变"
              autocomplete="off"
              :disabled="clearToken"
            />
            <button
              class="admin-btn admin-btn--icon"
              type="button"
              :disabled="clearToken"
              :aria-label="showToken ? '隐藏 Token' : '显示 Token'"
              @click="showToken = !showToken"
            >
              <AppIcon :name="showToken ? 'ri-eye-off-line' : 'ri-eye-line'" :size="14" />
            </button>
            <button
              class="admin-btn admin-btn--primary"
              type="button"
              :disabled="savingToken || (!token.trim() && !clearToken)"
              @click="saveToken"
            >
              保存 Token
            </button>
          </div>
          <span class="admin-field__hint">Token 加密保存在服务端，不会回显；站点地址取自「系统设置 - 站点信息」。</span>
        </label>

        <div class="token-status">
          <span class="admin-badge" :class="settings.configured ? 'admin-badge--ok' : 'admin-badge--off'">
            {{ settings.configured ? 'TOKEN READY' : 'TOKEN MISSING' }}
          </span>
          <span class="admin-mono" :class="{ 'token-status__warn': !settings.siteUrl }">
            SITE // {{ settings.siteUrl || 'NOT SET' }}
          </span>
          <span class="admin-mono">UPDATED // {{ settings.updatedAt || '—' }}</span>
          <label class="admin-check">
            <input v-model="clearToken" type="checkbox" />
            <span>清除已保存 Token</span>
          </label>
        </div>
      </div>
    </AdminPanel>

    <AdminPanel title="Sitemap 设置" en="SITEMAP_CONFIG">
      <div class="sitemap-grid">
        <div class="sitemap-form">
          <label class="admin-field">
            <span class="admin-field__label">CHANGEFREQ / 更新频率</span>
            <select v-model="sitemapForm.changefreq" class="admin-select">
              <option v-for="item in changefreqOptions" :key="item.value" :value="item.value">
                {{ item.label }}
              </option>
            </select>
            <span class="admin-field__hint">写入 sitemap.xml 的 changefreq 字段，对已发布文章生效。</span>
          </label>

          <label class="admin-field">
            <span class="admin-field__label">ARTICLE_PRIORITY / 文章优先级</span>
            <input
              v-model.number="sitemapForm.priority"
              class="admin-input"
              type="number"
              min="0.1"
              max="1"
              step="0.1"
            />
            <span class="admin-field__hint">范围 0.1 ~ 1.0；首页固定 1.0，静态页 0.6，分类页 0.7，标签页 0.5。</span>
          </label>

          <div class="sitemap-checks">
            <label class="admin-check">
              <input v-model="sitemapForm.includePages" type="checkbox" />
              <span>收录静态页面</span>
            </label>
            <label class="admin-check">
              <input v-model="sitemapForm.includeCate" type="checkbox" />
              <span>收录分类页</span>
            </label>
            <label class="admin-check">
              <input v-model="sitemapForm.includeTag" type="checkbox" />
              <span>收录标签页</span>
            </label>
          </div>

          <div class="sitemap-actions">
            <button
              class="admin-btn admin-btn--primary"
              type="button"
              :disabled="savingSitemap"
              @click="saveSitemap"
            >
              {{ savingSitemap ? '保存中…' : '保存设置' }}
            </button>
            <button
              class="admin-btn"
              type="button"
              :disabled="generatingSitemap || !sitemapReady"
              :title="sitemapHint"
              @click="generateSitemap"
            >
              <AppIcon
                :name="generatingSitemap ? 'ri-loader-4-line' : 'ri-file-code-line'"
                :size="13"
                :spin="generatingSitemap"
              />
              {{ generatingSitemap ? '生成中…' : '生成 Sitemap' }}
            </button>
          </div>
        </div>

        <div class="sitemap-status">
          <span class="admin-badge" :class="sitemap.url ? 'admin-badge--ok' : 'admin-badge--off'">
            {{ sitemap.url ? 'SITEMAP READY' : 'NOT GENERATED' }}
          </span>
          <a
            v-if="sitemap.url"
            class="admin-mono sitemap-link"
            :href="sitemap.url"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ sitemap.url }}
          </a>
          <span v-else class="admin-mono">{{ sitemapHint || 'NO FILE' }}</span>
          <span class="admin-mono">URLS // {{ sitemap.count }}</span>
          <span class="admin-mono">SIZE // {{ sitemap.size }} B</span>
          <span class="admin-mono">GENERATED // {{ sitemap.generatedAt || '—' }}</span>
        </div>
      </div>
    </AdminPanel>

    <div v-if="lastResult" class="push-result">
      <div class="push-result__head">
        <span>[ PUSH REPORT ]</span>
        <span>REQUEST {{ lastResult.total }}</span>
        <span>SUCCESS {{ lastResult.success }}</span>
        <span>FAILED {{ lastResult.failed }}</span>
        <span>SKIPPED {{ lastResult.skipped }}</span>
        <span v-if="lastResult.remain !== null">REMAIN {{ lastResult.remain }}</span>
        <button class="admin-btn admin-btn--sm" type="button" @click="lastResult = null">关闭</button>
      </div>
      <div v-if="problemItems.length" class="push-result__messages">
        <p v-for="item in problemItems" :key="item.id">
          [{{ item.status.toUpperCase() }}] {{ item.title || item.id }} — {{ item.message }}
        </p>
      </div>
    </div>

    <AdminPanel title="文章推送" en="ARTICLE_PUSH" :count="filtered.length">
      <template #actions>
        <button class="admin-btn admin-btn--sm" type="button" :disabled="loading" @click="reload">
          <AppIcon name="ri-refresh-line" :size="13" /> 刷新
        </button>
      </template>

      <div class="admin-toolbar">
        <div class="admin-toolbar__search">
          <AppIcon name="ri-search-line" :size="14" />
          <input v-model="keyword" class="admin-input" placeholder="搜索标题 / 链接…" />
        </div>
        <div class="filter-tabs" role="group" aria-label="推送状态筛选">
          <button type="button" :class="{ 'is-active': filter === 'all' }" @click="filter = 'all'">全部</button>
          <button type="button" :class="{ 'is-active': filter === 'pending' }" @click="filter = 'pending'">未推送</button>
          <button type="button" :class="{ 'is-active': filter === 'pushed' }" @click="filter = 'pushed'">已推送</button>
        </div>
        <div class="admin-toolbar__right">
          <button class="admin-btn admin-btn--sm" type="button" :disabled="!selectableIds.length" @click="selectAll">
            全选未推送
          </button>
          <button class="admin-btn admin-btn--sm" type="button" :disabled="!selected.length" @click="clearSelection">
            清空
          </button>
          <button
            class="admin-btn admin-btn--sm admin-btn--primary"
            type="button"
            :disabled="!selected.length || busy || !pushReady"
            :title="pushHint"
            @click="batchPush"
          >
            <AppIcon name="ri-send-plane-2-line" :size="13" />
            批量推送{{ selected.length ? ` [ ${selected.length} ]` : '' }}
          </button>
        </div>
      </div>

      <EmptyState
        v-if="!loading && filtered.length === 0"
        :text="loadError ? '文章列表加载失败' : '暂无匹配文章'"
        :hint="loadError || '调整筛选条件，或先在文章管理中发布文章'"
      />
      <AdminTable
        v-else
        row-key="id"
        :rows="filtered"
        :columns="[
          { key: 'pick', label: 'SEL', width: '48px', align: 'center' },
          { key: 'no', label: 'NO', width: '52px' },
          { key: 'title', label: '文章标题' },
          { key: 'url', label: '推送链接', width: '250px' },
          { key: 'date', label: '发布日期', width: '110px' },
          { key: 'status', label: '状态', width: '96px' },
          { key: 'actions', label: '操作', width: '112px', align: 'center' },
        ]"
      >
        <template #cell-pick="{ row }">
          <input
            type="checkbox"
            :checked="selected.includes((row as BaiduArticle).id)"
            :disabled="!canPush(row as BaiduArticle) || busy"
            :aria-label="`选择 ${(row as BaiduArticle).title}`"
            @click.stop="toggleSelect((row as BaiduArticle).id)"
          />
        </template>
        <template #cell-no="{ row }">
          <span class="admin-num">{{ String(articles.indexOf(row as BaiduArticle) + 1).padStart(2, '0') }}</span>
        </template>
        <template #cell-title="{ row }">
          <div class="push-title">
            <span class="admin-truncate">{{ (row as BaiduArticle).title }}</span>
            <span
              v-if="(row as BaiduArticle).pushed"
              class="admin-badge admin-badge--ok"
              :title="`推送时间 ${(row as BaiduArticle).pushedAt}`"
            >
              已推送
            </span>
          </div>
        </template>
        <template #cell-url="{ row }">
          <a
            v-if="(row as BaiduArticle).url"
            class="admin-mono push-url"
            :href="(row as BaiduArticle).url"
            target="_blank"
            rel="noopener noreferrer"
            @click.stop
          >
            {{ (row as BaiduArticle).url.replace(/^https?:\/\//, '') }}
          </a>
          <span v-else class="admin-mono">—</span>
        </template>
        <template #cell-date="{ row }">
          <span class="admin-mono">{{ (row as BaiduArticle).date || '—' }}</span>
        </template>
        <template #cell-status="{ row }">
          <span
            class="admin-badge"
            :class="(row as BaiduArticle).status === 'published' ? 'admin-badge--ok' : 'admin-badge--off'"
          >
            {{ statusLabel((row as BaiduArticle).status) }}
          </span>
        </template>
        <template #cell-actions="{ row }">
          <span v-if="(row as BaiduArticle).status !== 'published'" class="admin-mono">—</span>
          <button
            v-else
            class="admin-btn admin-btn--sm admin-btn--primary"
            type="button"
            :disabled="busy || !pushReady"
            :title="(row as BaiduArticle).pushed ? '重新推送' : '手动推送'"
            @click.stop="pushOne(row as BaiduArticle, (row as BaiduArticle).pushed)"
          >
            <AppIcon
              :name="pushingId === (row as BaiduArticle).id ? 'ri-loader-4-line' : 'ri-send-plane-2-line'"
              :size="13"
              :spin="pushingId === (row as BaiduArticle).id"
            />
            {{ (row as BaiduArticle).pushed ? '重推' : '推送' }}
          </button>
        </template>
      </AdminTable>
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

:deep(.admin-table input[type='checkbox']) {
  width: 14px;
  height: 14px;
  accent-color: var(--hud-red);
  cursor: pointer;
}

:deep(.admin-table input[type='checkbox']:disabled) {
  cursor: not-allowed;
  opacity: 0.4;
}

.token-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 250px;
  gap: 20px;
  padding: 16px;
}

.token-row {
  display: flex;
  gap: 8px;

  .admin-input {
    min-width: 0;
    flex: 1;
  }
}

.token-status {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 9px;
  padding-left: 20px;
  border-left: 1px solid var(--hud-line);

  &__warn {
    color: var(--hud-red);
  }

  .admin-check {
    min-height: auto;
  }
}

.sitemap-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 250px;
  gap: 20px;
  padding: 16px;
}

.sitemap-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sitemap-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
}

.sitemap-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sitemap-status {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 9px;
  padding-left: 20px;
  border-left: 1px solid var(--hud-line);
}

.sitemap-link {
  max-width: 100%;
  overflow: hidden;
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    color: var(--hud-red);
  }
}

.filter-tabs {
  display: flex;
  border: 1px solid var(--hud-line-2);

  button {
    min-height: 30px;
    padding: 0 12px;
    border: 0;
    border-right: 1px solid var(--hud-line-2);
    background: transparent;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.05em;
    color: var(--hud-sub);
    cursor: pointer;

    &:last-child {
      border-right: 0;
    }

    &:hover {
      color: var(--hud-text);
    }

    &.is-active {
      color: var(--hud-red);
      background: var(--hud-panel-2);
    }
  }
}

.push-result {
  margin-bottom: 2px;
  border: 1px solid var(--hud-line-2);
  border-left: 3px solid var(--hud-red);
  background: var(--hud-panel);

  &__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 14px;
    padding: 10px 14px;
    border-bottom: 1px solid var(--hud-line);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.06em;
    color: var(--hud-sub);

    span:first-child {
      color: var(--hud-red);
    }

    .admin-btn {
      margin-left: auto;
    }
  }

  &__messages {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 14px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    line-height: 1.6;
    color: var(--hud-sub);

    p {
      margin: 0;
    }
  }
}

.push-title {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;

  .admin-truncate {
    flex: 1;
  }
}

.push-url {
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    color: var(--hud-red);
  }
}

@media (max-width: 900px) {
  .token-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .token-status {
    padding-top: 14px;
    padding-left: 0;
    border-top: 1px solid var(--hud-line);
    border-left: 0;
  }

  .sitemap-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .sitemap-status {
    padding-top: 14px;
    padding-left: 0;
    border-top: 1px solid var(--hud-line);
    border-left: 0;
  }
}

@media (max-width: 640px) {
  .token-row {
    flex-wrap: wrap;
  }
}
</style>
