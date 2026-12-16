<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminTable from '@/components/admin/AdminTable.vue';
import AdminPager from '@/components/admin/AdminPager.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { useSection } from '@/composables/useSection';
import { useConfigStore } from '@/stores/config';
import { siteData } from '@/stores/siteState';
import {
  fetchAdminPushPage,
  pushIndexNowRequest,
  saveIndexNowKeyRequest,
  type BaiduArticle,
  type IndexNowPushItem,
} from '@/api/site';

const { show } = useAdminToast();
const config = useConfigStore();
const { loading: settingsLoading, reload: reloadSettings } = useSection('admin/indexnow');

const settings = computed(() => siteData.indexnowSettings);
const pageSize = computed(() => Math.max(1, config.listPageSize || 8));
const articles = ref<BaiduArticle[]>([]);
const total = ref(0);
const pushedTotal = ref(0);
const page = ref(1);
const loading = ref(false);
const loadError = ref('');
const key = ref('');
const showKey = ref(false);
const clearKey = ref(false);
const savingKey = ref(false);
const keyword = ref('');
const filter = ref<'all' | 'pending' | 'pushed'>('all');
const selected = ref<string[]>([]);
const pushing = ref(false);
const pushingId = ref('');
const results = ref<IndexNowPushItem[]>([]);
const pushStatus = ref(0);

const pushReady = computed(() => settings.value.configured && settings.value.siteUrl !== '');
const pushHint = computed(() => {
  if (!settings.value.configured) return '请先保存 IndexNow 密钥';
  if (!settings.value.siteUrl) return '请先在系统设置中填写站点地址';
  return '';
});
const selectableIds = computed(() => articles.value.filter(canPush).map((item) => item.id));
const busy = computed(() => pushing.value || pushingId.value !== '');

async function load() {
  loading.value = true;
  loadError.value = '';
  try {
    const result = await fetchAdminPushPage({
      channel: 'indexnow',
      page: page.value,
      pageSize: pageSize.value,
      keyword: keyword.value.trim(),
      pushed: filter.value,
    });
    articles.value = result.list;
    total.value = result.pagination.total;
    pushedTotal.value = result.pushedTotal;
    if (result.pagination.totalPages > 0 && page.value > result.pagination.totalPages) {
      page.value = result.pagination.totalPages;
      await load();
    }
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '列表加载失败';
    articles.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

let debounce: ReturnType<typeof setTimeout> | undefined;
function reloadDebounced() {
  if (debounce) clearTimeout(debounce);
  debounce = setTimeout(load, 200);
}
watch([keyword, filter], () => {
  page.value = 1;
  selected.value = [];
  reloadDebounced();
});
watch(page, reloadDebounced);
onMounted(load);

function canPush(item: BaiduArticle): boolean {
  return item.status === 'published' && item.url !== '';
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

function generateKey() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  clearKey.value = false;
  showKey.value = true;
  key.value = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function saveKey() {
  if (!clearKey.value && !key.value.trim()) return show('请输入 IndexNow 密钥');
  if (savingKey.value) return;

  const wasClear = clearKey.value;
  savingKey.value = true;
  try {
    const result = await saveIndexNowKeyRequest({ key: key.value.trim(), clearKey: wasClear });
    Object.assign(siteData.indexnowSettings, result.indexnowSettings);
    key.value = '';
    clearKey.value = false;
    if (wasClear) {
      results.value = [];
      show('IndexNow 密钥已清除');
    } else {
      show('密钥已保存，验证文件已生成');
    }
    reloadSettings();
    void load();
  } catch (error) {
    show(errorMessage(error));
  } finally {
    savingKey.value = false;
  }
}

async function runPush(urls: string[], id = '') {
  if (!pushReady.value) return show(pushHint.value);
  if (!urls.length || busy.value) return;
  if (id) pushingId.value = id;
  else pushing.value = true;

  try {
    const result = await pushIndexNowRequest({ urls });
    results.value = result.results;
    pushStatus.value = result.status;
    selected.value = [];
    show(result.status === 202 ? `已提交 ${result.success} 条，等待密钥验证` : `推送成功：${result.success} 条`);
    await load();
  } catch (error) {
    show(errorMessage(error));
  } finally {
    pushing.value = false;
    pushingId.value = '';
  }
}

async function pushOne(item: BaiduArticle) {
  if (item.pushed && !window.confirm(`确认重新推送「${item.title}」到 IndexNow？`)) return;
  await runPush([item.url], item.id);
}

async function batchPush() {
  if (!selected.value.length || busy.value) return;
  if (!window.confirm(`确认推送选中的 ${selected.value.length} 篇文章到 IndexNow？`)) return;
  const urls = articles.value
    .filter((item) => selected.value.includes(item.id))
    .map((item) => item.url)
    .filter(Boolean);
  await runPush(urls);
}

function closeResult() {
  results.value = [];
  pushStatus.value = 0;
}

function refresh() {
  void load();
  reloadSettings();
}
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// SITE_MODULE [ INDEXNOW ]</p>
        <h1 class="admin-page__title">IndexNow</h1>
        <p class="admin-page__desc">配置密钥并主动推送文章链接，必应等引擎收到后立即抓取，无需等待蜘蛛发现</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ total }} ] ARTICLES</span>
        <span>[ {{ pushedTotal }} ] PUSHED</span>
      </div>
    </header>

    <AdminPanel title="密钥设置" en="INDEXNOW_KEY">
      <div class="key-grid">
        <div class="key-form">
          <label class="admin-field">
            <span class="admin-field__label">INDEXNOW_KEY / 推送密钥</span>
            <div class="key-row">
              <input
                v-model="key"
                :type="showKey ? 'text' : 'password'"
                class="admin-input"
                placeholder="留空表示保持原密钥不变"
                autocomplete="off"
                :disabled="clearKey"
              />
              <button
                class="admin-btn admin-btn--icon"
                type="button"
                :disabled="clearKey"
                :aria-label="showKey ? '隐藏密钥' : '显示密钥'"
                @click="showKey = !showKey"
              >
                <AppIcon :name="showKey ? 'ri-eye-off-line' : 'ri-eye-line'" :size="14" />
              </button>
              <button
                class="admin-btn"
                type="button"
                :disabled="clearKey"
                title="生成 32 位十六进制密钥"
                @click="generateKey"
              >
                <AppIcon name="ri-refresh-line" :size="13" /> 生成
              </button>
              <button
                class="admin-btn admin-btn--primary"
                type="button"
                :disabled="savingKey || (!key.trim() && !clearKey)"
                @click="saveKey"
              >
                保存密钥
              </button>
            </div>
            <span class="admin-field__hint">
              密钥为 8~128 位字母、数字或连字符；保存后自动生成站点根目录验证文件，密钥明文不回显。
            </span>
          </label>
          <label class="admin-check">
            <input v-model="clearKey" type="checkbox" />
            <span>清除已保存密钥（同时删除验证文件）</span>
          </label>
        </div>

        <div class="key-status">
          <span class="admin-badge" :class="settings.configured ? 'admin-badge--ok' : 'admin-badge--off'">
            {{ settings.configured ? 'KEY READY' : 'KEY MISSING' }}
          </span>
          <a
            v-if="settings.keyFileUrl"
            class="admin-mono key-status__link"
            :href="settings.keyFileUrl"
            target="_blank"
            rel="noopener noreferrer"
            :title="settings.keyFileUrl"
          >
            VERIFY // {{ settings.keyFileUrl }}
          </a>
          <span v-else class="admin-mono">VERIFY // —</span>
          <span class="admin-mono">SITE // {{ settings.siteUrl || 'NOT SET' }}</span>
          <span class="admin-mono">ENDPOINT // {{ settings.endpoint || '—' }}</span>
          <span class="admin-mono">UPDATED // {{ settings.updatedAt || '—' }}</span>
        </div>
      </div>
    </AdminPanel>

    <div v-if="results.length" class="push-result">
      <div class="push-result__head">
        <span>[ PUSH REPORT ]</span>
        <span>STATUS {{ pushStatus }}</span>
        <span>TOTAL {{ results.length }}</span>
        <button class="admin-btn admin-btn--sm" type="button" @click="closeResult">关闭</button>
      </div>
      <div class="push-result__messages">
        <p v-for="item in results" :key="item.url">[{{ item.status.toUpperCase() }}] {{ item.url }} — {{ item.message }}</p>
      </div>
    </div>

    <AdminPanel title="文章推送" en="ARTICLE_PUSH" :count="total">
      <template #actions>
        <button class="admin-btn admin-btn--sm" type="button" :disabled="loading || settingsLoading" @click="refresh">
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
            <AppIcon :name="pushing ? 'ri-loader-4-line' : 'ri-send-plane-2-line'" :size="13" :spin="pushing" />
            批量推送{{ selected.length ? ` [ ${selected.length} ]` : '' }}
          </button>
        </div>
      </div>

      <EmptyState
        v-if="!loading && articles.length === 0"
        :text="loadError ? '文章列表加载失败' : '暂无匹配文章'"
        :hint="loadError || '调整筛选条件，或先在文章管理中发布文章'"
      />
      <template v-else>
      <AdminTable
        row-key="id"
        :rows="articles"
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
          <span class="admin-num">{{ String((page - 1) * pageSize + articles.indexOf(row as BaiduArticle) + 1).padStart(2, '0') }}</span>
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
            :disabled="busy || !pushReady || !(row as BaiduArticle).url"
            :title="(row as BaiduArticle).pushed ? '重新推送' : '手动推送'"
            @click.stop="pushOne(row as BaiduArticle)"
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
      <AdminPager v-model="page" :total="total" :page-size="pageSize" />
      </template>
    </AdminPanel>

    <AdminPanel title="推送说明" en="HOW_IT_WORKS">
      <div class="push-guide">
        <p>01 密钥保存后会在站点根目录生成同名 <span class="admin-mono">.txt</span> 验证文件。</p>
        <p>02 推送时服务端向全球端点提交文章链接，一次提交同步给所有支持 IndexNow 的引擎。</p>
        <p>03 首次提交返回 202 表示已接收、待引擎验证密钥；之后正常返回 200。</p>
        <p>04 HTTP 200 仅代表已收到，是否收录仍由各搜索引擎决定。</p>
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

.key-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 250px;
  gap: 20px;
  padding: 16px;
}

.key-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.key-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  .admin-input {
    min-width: 180px;
    flex: 1;
  }
}

.key-status {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 9px;
  padding-left: 20px;
  border-left: 1px solid var(--hud-line);

  &__link {
    max-width: 100%;
    overflow: hidden;
    text-decoration: none;
    text-overflow: ellipsis;
    white-space: nowrap;

    &:hover {
      color: var(--hud-red);
    }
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

.push-guide {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 16px;
  font-size: 11px;
  line-height: 1.7;
  color: var(--hud-sub);

  p {
    margin: 0;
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
      overflow-wrap: anywhere;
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
  .key-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .key-status {
    padding-top: 14px;
    padding-left: 0;
    border-top: 1px solid var(--hud-line);
    border-left: 0;
  }
}
</style>
