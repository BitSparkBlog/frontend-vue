<script setup lang="ts">
import { computed, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { useSection } from '@/composables/useSection';
import { siteData } from '@/stores/siteState';
import {
  pushIndexNowRequest,
  saveIndexNowKeyRequest,
  type IndexNowPushItem,
} from '@/api/site';

const { show } = useAdminToast();
const { loading, reload } = useSection('admin/indexnow');

const settings = computed(() => siteData.indexnowSettings);
const key = ref('');
const showKey = ref(false);
const clearKey = ref(false);
const savingKey = ref(false);
const urlsText = ref('');
const pushing = ref(false);
const results = ref<IndexNowPushItem[]>([]);
const pushStatus = ref(0);

const pushReady = computed(() => settings.value.configured && settings.value.siteUrl !== '');
const pushHint = computed(() => {
  if (!settings.value.configured) return '请先保存 IndexNow 密钥';
  if (!settings.value.siteUrl) return '请先在系统设置中填写站点地址';
  return '';
});
const parsedUrls = computed(() =>
  urlsText.value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter((item) => item !== ''),
);

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '操作失败';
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
      reload();
    }
  } catch (error) {
    show(errorMessage(error));
  } finally {
    savingKey.value = false;
  }
}

async function pushUrls() {
  if (!pushReady.value) return show(pushHint.value);
  if (!parsedUrls.value.length) return show('请填写要推送的链接');
  if (parsedUrls.value.length > 10000) return show('单次最多推送 10000 条链接');
  if (pushing.value) return;

  pushing.value = true;
  try {
    const result = await pushIndexNowRequest({ urls: parsedUrls.value });
    results.value = result.results;
    pushStatus.value = result.status;
    show(result.status === 202 ? `已提交 ${result.success} 条，等待密钥验证` : `推送成功：${result.success} 条`);
  } catch (error) {
    show(errorMessage(error));
  } finally {
    pushing.value = false;
  }
}

function closeResult() {
  results.value = [];
  pushStatus.value = 0;
}
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// SITE_MODULE [ INDEXNOW ]</p>
        <h1 class="admin-page__title">IndexNow</h1>
        <p class="admin-page__desc">配置密钥并主动推送链接，必应等引擎收到后立即抓取，无需等待蜘蛛发现</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ parsedUrls.length }} ] URLS</span>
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

    <AdminPanel title="手动推送" en="MANUAL_PUSH" :count="parsedUrls.length">
      <template #actions>
        <button class="admin-btn admin-btn--sm" type="button" :disabled="loading" @click="reload">
          <AppIcon name="ri-refresh-line" :size="13" /> 刷新
        </button>
      </template>

      <div class="push-grid">
        <div class="push-form">
          <label class="admin-field">
            <span class="admin-field__label">URL_LIST / 推送链接（每行一条）</span>
            <textarea
              v-model="urlsText"
              class="admin-textarea"
              rows="10"
              placeholder="https://www.sundongliang.cn/article/xxx&#10;https://www.sundongliang.cn/tag/xxx"
              spellcheck="false"
            />
            <span class="admin-field__hint">
              链接必须与站点同域，单次最多 10000 条；新增、更新或删除内容后推送效果最佳。
            </span>
          </label>
          <div class="push-actions">
            <button
              class="admin-btn admin-btn--primary"
              type="button"
              :disabled="pushing || !parsedUrls.length || !pushReady"
              :title="pushHint"
              @click="pushUrls"
            >
              <AppIcon :name="pushing ? 'ri-loader-4-line' : 'ri-send-plane-2-line'" :size="13" :spin="pushing" />
              {{ pushing ? '推送中…' : '推送链接' }}
            </button>
            <button class="admin-btn" type="button" :disabled="!urlsText" @click="urlsText = ''">
              清空
            </button>
          </div>
        </div>

        <div class="push-guide">
          <p class="push-guide__head">// HOW IT WORKS</p>
          <p>01 密钥保存后会在站点根目录生成同名 <span class="admin-mono">.txt</span> 验证文件。</p>
          <p>02 推送时服务端向全球端点提交链接，一次提交同步给所有支持 IndexNow 的引擎。</p>
          <p>03 首次提交返回 202 表示已接收、待引擎验证密钥；之后正常返回 200。</p>
          <p>04 HTTP 200 仅代表已收到，是否收录仍由各搜索引擎决定。</p>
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

.key-grid,
.push-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 250px;
  gap: 20px;
  padding: 16px;
}

.key-form,
.push-form {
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

.push-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.push-guide {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding-left: 20px;
  border-left: 1px solid var(--hud-line);
  font-size: 11px;
  line-height: 1.7;
  color: var(--hud-sub);

  p {
    margin: 0;
  }

  &__head {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.06em;
    color: var(--hud-red);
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

@media (max-width: 900px) {
  .key-grid,
  .push-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .key-status,
  .push-guide {
    padding-top: 14px;
    padding-left: 0;
    border-top: 1px solid var(--hud-line);
    border-left: 0;
  }
}
</style>
