<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { useSection } from '@/composables/useSection';
import { siteData } from '@/stores/siteState';
import {
  generateBaiduSitemapRequest,
  saveBaiduSitemapRequest,
  type BaiduSitemapPayload,
} from '@/api/site';

const { show } = useAdminToast();
const { loading } = useSection('admin/baidu');

const sitemap = computed(() => siteData.baiduSettings.sitemap);
const siteUrl = computed(() => siteData.baiduSettings.siteUrl);
const sitemapReady = computed(() => siteUrl.value !== '');
const sitemapHint = computed(() => (sitemapReady.value ? '' : '请先在系统设置中填写站点地址'));

const sitemapForm = reactive<BaiduSitemapPayload>({
  perPage: 1000,
  includeCate: true,
  includeTag: false,
  includePages: true,
});
const savingSitemap = ref(false);
const generatingSitemap = ref(false);

watch(
  sitemap,
  (value) => {
    if (!value) return;
    sitemapForm.perPage = value.perPage;
    sitemapForm.includeCate = value.includeCate;
    sitemapForm.includeTag = value.includeTag;
    sitemapForm.includePages = value.includePages;
  },
  { immediate: true },
);

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '操作失败';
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
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// SITE_MODULE [ SITEMAP ]</p>
        <h1 class="admin-page__title">网站地图</h1>
        <p class="admin-page__desc">配置 Sitemap 生成规则，供百度、必应等搜索引擎发现站点链接</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ sitemap.count }} ] URLS</span>
      </div>
    </header>

    <AdminPanel title="Sitemap 设置" en="SITEMAP_CONFIG">
      <div class="sitemap-grid">
        <div class="sitemap-form">
          <label class="admin-field">
            <span class="admin-field__label">LINKS_PER_PAGE / 每页链接数</span>
            <input
              v-model.number="sitemapForm.perPage"
              class="admin-input"
              type="number"
              min="1"
              max="50000"
              step="1"
            />
            <span class="admin-field__hint">范围 1 ~ 50000；标签、分类、文章按此值拆分为多个子 sitemap。</span>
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
              :disabled="generatingSitemap || !sitemapReady || loading"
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

@media (max-width: 900px) {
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
</style>
