<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import IconPicker from '@/components/common/IconPicker.vue';
import CoordinatePicker from '@/components/common/CoordinatePicker.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { useConfigStore } from '@/stores/config';
import { adminSettings } from '@/data/admin';
import type { AdminSettingGroup } from '@/data/admin';
import { siteData, applyProfile, loadSection } from '@/stores/siteState';
import {
  saveProfileRequest,
  uploadAvatarRequest,
  saveBrandRequest,
  uploadBrandRequest,
  saveSiteRequest,
  saveSettingsRequest,
  saveAiSettingsRequest,
  saveAmapSettingsRequest,
  uploadImageRequest,
} from '@/api/site';
import type { AiSettingsPayload, BrandConfig, BrandField, SiteConfig } from '@/api/site';
import type { Profile } from '@/types';

const { show } = useAdminToast();
const config = useConfigStore();
const groups = reactive<AdminSettingGroup[]>(JSON.parse(JSON.stringify(adminSettings)));

/**
 * admin/settings 由 useSection 在 onMounted 异步拉取，组件初始化时 adminSettings 往往是空数组，
 * 直接深拷贝会得到空分组（刷新后看不见显示/互动设置）。数据到位且本地未编辑时补进来。
 */
watch(
  adminSettings,
  (list) => {
    if (list.length && groups.length === 0) {
      groups.splice(0, 0, ...JSON.parse(JSON.stringify(list)));
    }
  },
  { deep: true, immediate: true }
);

/* AI 编写：接口地址 / 模型可编辑，密钥只在服务端加密存储，不回填明文 */
const aiSettings = reactive<AiSettingsPayload>({ apiKey: '', baseUrl: '', model: '', protocol: 'openai-response', clearApiKey: false });
const aiSynced = ref(false);

function syncAiFromStore() {
  const stored = siteData.admin.adminAiSettings;
  aiSettings.apiKey = '';
  aiSettings.clearApiKey = false;
  aiSettings.baseUrl = stored.baseUrl ?? '';
  aiSettings.model = stored.model ?? '';
  aiSettings.protocol = stored.protocol ?? 'openai-response';
}

watch(
  () => siteData.admin.adminAiSettings,
  (next) => {
    if (aiSynced.value || !next || typeof next.configured !== 'boolean') return;
    syncAiFromStore();
    aiSynced.value = true;
  },
  { deep: true, immediate: true }
);

/* 高德：Web 服务密钥只在服务端加密存储不回填；JSAPI Key / 安全密钥需浏览器明文加载，按接口回显 */
const amapSettings = reactive({
  key: '',
  clearKey: false,
  jsapiKey: '',
  securityJsCode: '',
});

watch(
  () => siteData.admin.amapSettings,
  (next) => {
    if (!next || typeof next.configured !== 'boolean') return;
    amapSettings.jsapiKey = next.jsapiKey ?? '';
    amapSettings.securityJsCode = next.securityJsCode ?? '';
  },
  { deep: true, immediate: true }
);

/* 个人资料：统一数据源 profile，保存后同步前台各展示位 */
const profile = reactive<Profile>({ ...siteData.profile });
const uploadingAvatar = ref(false);
const tagsText = ref(profile.tags?.join('、') ?? '');

async function onAvatarChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  uploadingAvatar.value = true;
  try {
    const result = await uploadAvatarRequest(file);
    profile.avatar = result.url;
    show('头像已上传，点击底部「保存配置」后生效');
  } catch (error) {
    show(error instanceof Error ? error.message : '头像上传失败');
  } finally {
    uploadingAvatar.value = false;
    input.value = '';
  }
}

/** v-model.number 在清空输入框时得到空字符串，写接口前统一转成 null */
function coordinate(value: number | string | null): number | null {
  return value === '' || value === null ? null : Number(value);
}

async function persistProfile() {
  const payload: Profile = {
    ...profile,
    homeLongitude: coordinate(profile.homeLongitude as number | string | null),
    homeLatitude: coordinate(profile.homeLatitude as number | string | null),
    tags: tagsText.value.split(/[、,，]/).map((s) => s.trim()).filter(Boolean),
  };
  const saved = await saveProfileRequest(payload);
  applyProfile(saved);
  Object.assign(profile, saved);
  tagsText.value = saved.tags.join('、');
}

/* 品牌标识：上传后由底部「保存配置」统一写入 web_config */
const brand = reactive<BrandConfig>({
  logo: siteData.webConfig.logo ?? '',
  logoDark: siteData.webConfig.logoDark ?? '',
  favicon: siteData.webConfig.favicon ?? '',
});
const uploadingBrand = ref<BrandField | ''>('');

const brandFields = [
  {
    key: 'logo',
    label: 'LOGO / 浅色标识',
    hint: '浅色主题页头与页脚使用；JPG / PNG / WebP / GIF，≤ 2MB',
    action: '上传浅色 Logo',
    dark: false,
  },
  {
    key: 'logoDark',
    label: 'LOGO_DARK / 深色标识',
    hint: '深色主题页头与页脚使用；JPG / PNG / WebP / GIF，≤ 2MB',
    action: '上传深色 Logo',
    dark: true,
  },
  {
    key: 'favicon',
    label: 'FAVICON / 站点图标',
    hint: '浏览器标签页图标，建议 32×32 以上 PNG；留空则沿用默认 favicon.ico',
    action: '上传 Favicon',
    dark: false,
  },
] as const;

async function onBrandChange(field: BrandField, event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  uploadingBrand.value = field;
  try {
    const result = await uploadBrandRequest(field, file);
    brand[field] = result.url;
    show('图片已上传，点击底部「保存配置」后生效');
  } catch (error) {
    show(error instanceof Error ? error.message : '图片上传失败');
  } finally {
    uploadingBrand.value = '';
    input.value = '';
  }
}

async function persistBrand() {
  const saved = await saveBrandRequest({ ...brand });
  Object.assign(siteData.webConfig, saved);
  Object.assign(brand, saved);
}

/* 网站设置：站点信息 / SEO / 备案 / 页脚信息，统一写入 web_config */
/** 后端历史值为纯日期；datetime-local 需要 YYYY-MM-DDTHH:mm */
function toDateTimeLocal(value: string): string {
  const normalized = (value ?? '').trim().replace(' ', 'T');
  const matched = normalized.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?/);
  return matched ? `${matched[1]}T${matched[2] ?? '00:00'}` : '';
}

const foundedPicker = ref<HTMLInputElement | null>(null);

function openFoundedPicker() {
  const input = foundedPicker.value;
  if (!input) return;
  if (typeof input.showPicker === 'function') {
    input.showPicker();
  } else {
    input.focus();
    input.click();
  }
}

function siteFromConfig(): SiteConfig {
  const beian = siteData.webConfig.beian ?? [];
  return {
    title: siteData.webConfig.title ?? '',
    subtitle: siteData.webConfig.subtitle ?? '',
    siteUrl: siteData.webConfig.siteUrl ?? '',
    seoDescription: siteData.webConfig.seoDescription ?? '',
    keywords: siteData.webConfig.keywords ?? '',
    homeBgLight: siteData.webConfig.homeBgLight ?? '',
    homeBgDark: siteData.webConfig.homeBgDark ?? '',
    siteStartDate: toDateTimeLocal(siteData.siteStartDate),
    icp: beian.find((item) => item.type === 'icp')?.label ?? '',
    police: beian.find((item) => item.type === 'police')?.label ?? '',
    copyright: siteData.webConfig.footer ?? '',
    social: (siteData.webConfig.social ?? []).map((item) => ({ ...item, type: item.type ?? 'link' })),
    technologyList: JSON.parse(JSON.stringify(siteData.about.technologyList ?? [])),
  };
}

const site = reactive<SiteConfig>(siteFromConfig());

/**
 * 技术栈单独监听：about 分节可能晚于 loadPage 到位，或 loadPage 中其他接口失败，
 * 只在首次拿到非空列表时回填，避免覆盖用户正在编辑的内容。
 */
const techSynced = ref(false);
watch(
  () => siteData.about.technologyList,
  (list) => {
    if (techSynced.value || !Array.isArray(list) || list.length === 0) return;
    site.technologyList = JSON.parse(JSON.stringify(list)) as SiteConfig['technologyList'];
    techSynced.value = true;
  },
  { deep: true, immediate: true }
);

function addTech() {
  site.technologyList.push({ name: '', icon: 'vuejs' });
}

function removeTech(index: number) {
  site.technologyList.splice(index, 1);
}

function addSocial() {
  site.social.push({ name: '', url: '', icon: 'github', type: 'link' });
}

function removeSocial(index: number) {
  site.social.splice(index, 1);
}

/** 拖拽排序：整行可拖，按住任意位置记录来源索引，drop 时搬到目标位置 */
const draggingTech = ref<number | null>(null);
const draggingSocial = ref<number | null>(null);
const dropTarget = ref<{ kind: 'tech' | 'social'; index: number } | null>(null);

function dragStart(event: DragEvent, index: number, kind: 'tech' | 'social') {
  if (!event.dataTransfer) return;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', String(index));
  if (kind === 'tech') draggingTech.value = index;
  else draggingSocial.value = index;
}

function dragOver(event: DragEvent, index: number, kind: 'tech' | 'social') {
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  dropTarget.value = { kind, index };
}

function drop(event: DragEvent, index: number, kind: 'tech' | 'social') {
  event.preventDefault();
  const from = kind === 'tech' ? draggingTech.value : draggingSocial.value;
  if (from === null || from === index) return;
  const list = kind === 'tech' ? site.technologyList : site.social;
  if (from < 0 || from >= list.length) return;
  const [moved] = list.splice(from, 1);
  list.splice(index, 0, moved);
  dragEnd();
}

function dragEnd() {
  draggingTech.value = null;
  draggingSocial.value = null;
  dropTarget.value = null;
}

/** 悬停图片：图标仍由 IconPicker 选择，上传到 social 目录后由底部「保存配置」统一写入 */
const uploadingSocial = ref<number | null>(null);

async function onSocialImageChange(index: number, event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  uploadingSocial.value = index;
  try {
    const result = await uploadImageRequest('social', file);
    site.social[index].image = result.url;
    show('悬停图片已上传，点击底部「保存配置」后生效');
  } catch (error) {
    show(error instanceof Error ? error.message : '图片上传失败');
  } finally {
    uploadingSocial.value = null;
    input.value = '';
  }
}

/** 首页 Hero 背景（slide__bg）：上传到 home-bg 目录，底部「保存配置」统一写入 web_config */
type HomeBgMode = 'light' | 'dark';
const uploadingHomeBg = ref<HomeBgMode | ''>('');

async function onHomeBgChange(mode: HomeBgMode, event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  uploadingHomeBg.value = mode;
  try {
    const result = await uploadImageRequest('home-bg', file);
    if (mode === 'light') site.homeBgLight = result.url;
    else site.homeBgDark = result.url;
    show('背景图已上传，点击底部「保存配置」后生效');
  } catch (error) {
    show(error instanceof Error ? error.message : '背景图上传失败');
  } finally {
    uploadingHomeBg.value = '';
    input.value = '';
  }
}

function clearHomeBg(mode: HomeBgMode) {
  if (mode === 'light') site.homeBgLight = '';
  else site.homeBgDark = '';
}

const homeBgFields: { mode: HomeBgMode; label: string; hint: string }[] = [
  { mode: 'light', label: 'LIGHT / 浅色 Hero 背景', hint: '浅色主题首页 slide__bg，同时用于无封面文章的详情顶部；留空时沿用内置 Hero 图' },
  { mode: 'dark', label: 'DARK / 深色 Hero 背景', hint: '深色主题首页 slide__bg，同时用于无封面文章的详情顶部；留空时沿用内置 Hero 图' },
];

type SettingItem = AdminSettingGroup['items'][number];

/** 水印类型等字段按需显示：按同组其他字段的当前值判断 */
function isItemVisible(group: AdminSettingGroup, item: SettingItem): boolean {
  const rule = item.visibleWhen;
  if (!rule) return true;
  return group.items.find((candidate) => candidate.key === rule.key)?.value === rule.value;
}

/** 水印图片：上传到 watermark 目录，底部「保存配置」时随水印配置一起写入 */
const uploadingWatermark = ref(false);

async function onWatermarkImageChange(item: SettingItem, event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  uploadingWatermark.value = true;
  try {
    const result = await uploadImageRequest('watermark', file);
    item.value = result.url;
    show('水印图片已上传，点击底部「保存配置」后生效');
  } catch (error) {
    show(error instanceof Error ? error.message : '水印图片上传失败');
  } finally {
    uploadingWatermark.value = false;
    input.value = '';
  }
}

async function persistSite() {
  const social = site.social.map((item) => ({ ...item }));
  // github 已统一由 social 管理，不再作为独立字段提交，避免后端把它当成写入入口
  const { github: _github, ...siteFields } = site;
  const { webConfig: latest, technologyList, ...fields } = await saveSiteRequest({ ...siteFields, social });
  Object.assign(siteData.webConfig, latest);
  const { github: _savedGithub, ...restFields } = fields;
  Object.assign(site, restFields);
  // 后端对 link 类型不返回 type 字段，补默认值否则下拉框会变成空白（刷新后才正常）
  site.social.forEach((item) => {
    if (!item.type) item.type = 'link';
  });
  // 前台运行时间以 siteStartDate 为唯一数据源，保存后立即刷新
  siteData.siteStartDate = fields.siteStartDate;
  if (Array.isArray(technologyList) && Array.isArray(siteData.about.technologyList)) {
    siteData.about.technologyList.splice(
      0,
      siteData.about.technologyList.length,
      ...technologyList
    );
    site.technologyList = JSON.parse(JSON.stringify(technologyList));
  }
}

async function persistGroups() {
  const result = await saveSettingsRequest(JSON.parse(JSON.stringify(groups)));
  groups.splice(0, groups.length, ...result.groups);
  siteData.admin.adminSettings.splice(0, siteData.admin.adminSettings.length, ...result.groups);
  Object.assign(siteData.webConfig, result.webConfig);
  const display = result.groups.find((group) => group.key === 'display');
  if (display) {
    const values = Object.fromEntries(display.items.map((item) => [item.key, item.value]));
    config.applySiteSettings({
      dark: values.dark as boolean,
      themeTransition: values.themeTransition as boolean,
      fullImage: values.fullImage as boolean,
      pageSize: values.pageSize as number,
      mobilePageSize: values.mobilePageSize as number,
      listPageSize: values.listPageSize as number,
    });
  }
}

async function persistAi() {
  const result = await saveAiSettingsRequest({
    apiKey: aiSettings.apiKey.trim(),
    baseUrl: aiSettings.baseUrl.trim(),
    model: aiSettings.model.trim(),
    protocol: aiSettings.protocol,
    clearApiKey: aiSettings.clearApiKey,
  });
  Object.assign(siteData.admin.adminAiSettings, result.aiSettings);
  aiSettings.apiKey = '';
  aiSettings.clearApiKey = false;
}

async function persistAmap() {
  const result = await saveAmapSettingsRequest({
    key: amapSettings.key.trim(),
    clearKey: amapSettings.clearKey,
    jsapiKey: amapSettings.jsapiKey.trim(),
    securityJsCode: amapSettings.securityJsCode.trim(),
  });
  Object.assign(siteData.admin.amapSettings, result.amapSettings);
  amapSettings.key = '';
  amapSettings.clearKey = false;
}

/** 全页统一保存：各板块只编辑本地表单，由底部总保存栏一次写入 */
const saving = ref(false);

async function save() {
  if (saving.value) return;
  saving.value = true;
  const steps: { label: string; run: () => Promise<void> }[] = [
    { label: '网站设置', run: persistSite },
    { label: '个人资料', run: persistProfile },
    { label: '品牌标识', run: persistBrand },
    { label: 'AI 编写', run: persistAi },
    { label: '访客定位', run: persistAmap },
    { label: '显示 / 互动', run: persistGroups },
  ];
  try {
    for (const step of steps) {
      try {
        await step.run();
      } catch (error) {
        throw new Error(`${step.label}：${error instanceof Error ? error.message : '保存失败'}`);
      }
    }
    show('全部配置已保存');
  } catch (error) {
    show(error instanceof Error ? error.message : '配置保存失败');
  } finally {
    saving.value = false;
  }
}

function reset() {
  Object.assign(site, siteFromConfig());
  Object.assign(profile, siteData.profile);
  tagsText.value = profile.tags?.join('、') ?? '';
  Object.assign(brand, {
    logo: siteData.webConfig.logo ?? '',
    logoDark: siteData.webConfig.logoDark ?? '',
    favicon: siteData.webConfig.favicon ?? '',
  });
  syncAiFromStore();
  const fresh: AdminSettingGroup[] = JSON.parse(JSON.stringify(adminSettings));
  groups.splice(0, groups.length, ...fresh);
  show('全部配置已还原');
}

/**
 * 站点基础数据（webConfig / profile / siteStartDate / about）与 admin/settings 由本页自行加载。
 * 刷新页面时 store 是空的，setup 阶段深拷贝得到的 site / profile / brand 也是空表单；
 * 这些字段没有像 groups / ai / amap 那样监听 store，需在数据到位后回填一次。
 */
const baseSynced = ref(false);
function syncBaseFromStore() {
  Object.assign(site, siteFromConfig());
  Object.assign(profile, siteData.profile);
  tagsText.value = profile.tags?.join('、') ?? '';
  Object.assign(brand, {
    logo: siteData.webConfig.logo ?? '',
    logoDark: siteData.webConfig.logoDark ?? '',
    favicon: siteData.webConfig.favicon ?? '',
  });
}

async function loadPage() {
  try {
    // 任一分节失败不应阻断其余字段回填；原来用 Promise.all 会因为单个接口失败整页不回填。
    await Promise.allSettled([
      loadSection('site', 'webConfig'),
      loadSection('site', 'profile'),
      loadSection('site', 'siteStartDate'),
      loadSection('site', 'about'),
      loadSection('admin', 'settings'),
    ]);
    if (!baseSynced.value) {
      syncBaseFromStore();
      baseSynced.value = true;
    }
  } catch {
    // 兜底：即使回填异常也不能阻断页面交互；具体错误由保存操作反馈
  }
}
onMounted(loadPage);
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// SITE_MODULE [ CONFIGURATION ]</p>
        <h1 class="admin-page__title">系统设置</h1>
        <p class="admin-page__desc">站点基础信息、展示逻辑与互动策略</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ groups.length }} ] GROUPS</span>
        <span>[ {{ groups.reduce((s, g) => s + g.items.length, 0) }} ] FIELDS</span>
      </div>
    </header>

    <AdminPanel title="网站设置" en="SITE" code="// BASIC & FOOTER">
      <form class="settings-profile" @submit.prevent="save">
        <div class="admin-form-grid">
          <label class="admin-field">
            <span class="admin-field__label">TITLE / 站点标题</span>
            <input v-model="site.title" class="admin-input" placeholder="浏览器标签与站点标识" />
            <span class="admin-field__hint">写入页面 title 与站点标识</span>
          </label>
          <label class="admin-field">
            <span class="admin-field__label">SUBTITLE / 副标题</span>
            <input v-model="site.subtitle" class="admin-input" placeholder="一句话描述站点" />
            <span class="admin-field__hint">侧栏身份区展示，独立维护，不再由个人签名覆盖</span>
          </label>
          <label class="admin-field">
            <span class="admin-field__label">SITE URL / 站点地址</span>
            <input v-model="site.siteUrl" class="admin-input" placeholder="https://example.com" />
            <span class="admin-field__hint">友链页「本站信息」对外公布的站点地址</span>
          </label>
          <div class="admin-field">
            <span class="admin-field__label">FOUNDED / 建站时间</span>
            <div class="settings-datetime">
              <input
                ref="foundedPicker"
                v-model="site.siteStartDate"
                type="datetime-local"
                step="60"
                class="admin-input settings-datetime__input"
                aria-label="建站时间，精确到分钟"
              />
              <button
                type="button"
                class="settings-datetime__trigger"
                title="打开时间选择器"
                aria-label="打开建站时间选择器"
                @click="openFoundedPicker"
              >
                <AppIcon name="ri-calendar-line" :size="14" />
              </button>
            </div>
            <span class="admin-field__hint">精确到分钟，前台「运行时间」从此时间计算</span>
          </div>
          <label class="admin-field admin-form-grid--full">
            <span class="admin-field__label">SEO DESCRIPTION / SEO 描述</span>
            <textarea v-model="site.seoDescription" class="admin-textarea" placeholder="用于搜索引擎结果摘要" />
            <span class="admin-field__hint">写入 meta[name="description"]</span>
          </label>
          <label class="admin-field admin-form-grid--full">
            <span class="admin-field__label">KEYWORDS / 关键词</span>
            <input v-model="site.keywords" class="admin-input" placeholder="多个关键词用英文逗号分隔" />
            <span class="admin-field__hint">写入 meta[name="keywords"]</span>
          </label>
          <label class="admin-field">
            <span class="admin-field__label">ICP / 工信部备案号</span>
            <input v-model="site.icp" class="admin-input" placeholder="如：豫ICP备2025137014号" />
            <span class="admin-field__hint">页脚备案标识与官方查询链接</span>
          </label>
          <label class="admin-field">
            <span class="admin-field__label">POLICE / 公安网备案号</span>
            <input v-model="site.police" class="admin-input" placeholder="如：豫公网安备41138102000380号" />
            <span class="admin-field__hint">页脚公安备案标识与官方查询链接</span>
          </label>

          <p class="settings-subhead admin-form-grid--full">// HERO · 首页 / 无封面文章背景图（slide__bg）</p>
          <div class="home-bg-upload admin-form-grid--full">
            <div v-for="item in homeBgFields" :key="item.mode" class="home-bg-upload__item">
              <div class="home-bg-upload__preview">
                <img
                  v-if="item.mode === 'light' ? site.homeBgLight : site.homeBgDark"
                  :src="item.mode === 'light' ? site.homeBgLight : site.homeBgDark"
                  :alt="item.label"
                />
                <span v-else>[ NO_{{ item.mode.toUpperCase() }}_HERO ]</span>
              </div>
              <div class="home-bg-upload__meta">
                <span class="admin-field__label">{{ item.label }}</span>
                <span class="admin-field__hint">{{ item.hint }}；JPG / PNG / WebP / GIF，≤ 2MB，不加水印</span>
                <div class="home-bg-upload__actions">
                  <label class="admin-btn admin-btn--sm avatar-upload__trigger">
                    <AppIcon name="ri-upload-2-line" :size="12" />
                    {{ uploadingHomeBg === item.mode ? '上传中…' : `上传${item.mode === 'light' ? '浅色' : '深色'} Hero 图` }}
                    <input
                      class="avatar-upload__input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      :disabled="uploadingHomeBg === item.mode"
                      @change="onHomeBgChange(item.mode, $event)"
                    />
                  </label>
                  <button
                    v-if="item.mode === 'light' ? site.homeBgLight : site.homeBgDark"
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--danger"
                    @click="clearHomeBg(item.mode)"
                  >
                    [ 移除 ]
                  </button>
                </div>
              </div>
            </div>
          </div>

          <p class="settings-subhead admin-form-grid--full">// FOOTER · 页脚信息</p>
          <label class="admin-field admin-form-grid--full">
            <span class="admin-field__label">站点页脚介绍</span>
            <input v-model="site.copyright" class="admin-input" placeholder="页脚站点描述" />
          </label>
        </div>

        <!-- 首页技术栈：侧栏 TECH STACK 面板的数据源 -->
        <section class="settings-list">
          <p class="settings-subhead">// TECH STACK · 首页技术栈</p>
          <div v-if="site.technologyList.length" class="settings-list__rows">
            <div
              v-for="(item, index) in site.technologyList"
              :key="index"
              class="settings-list__row"
              :class="{
                'settings-list__row--dragging': draggingTech === index,
                'settings-list__row--drop-target': dropTarget?.kind === 'tech' && dropTarget.index === index,
              }"
              draggable="true"
              @dragstart="dragStart($event, index, 'tech')"
              @dragover="dragOver($event, index, 'tech')"
              @drop="drop($event, index, 'tech')"
              @dragend="dragEnd"
            >
              <span class="settings-list__lead">
                <AppIcon name="ri-drag-move-2-line" :size="12" class="settings-list__grip" title="拖拽排序" />
                <span class="settings-list__no">[ {{ String(index + 1).padStart(2, '0') }} ]</span>
              </span>
              <input v-model="item.name" class="admin-input" placeholder="技术名称，如 Vue" aria-label="技术名称" />
              <IconPicker v-model="item.icon" aria-label="选择技术图标" />
              <button
                type="button"
                class="admin-btn admin-btn--sm admin-btn--danger"
                title="移除"
                @click="removeTech(index)"
              >
                <AppIcon name="ri-delete-bin-line" :size="12" />
              </button>
            </div>
          </div>
          <p v-else class="settings-list__empty">[ NO_TECH ] 首页技术栈为空</p>
          <button type="button" class="admin-btn admin-btn--sm" @click="addTech">
            <AppIcon name="plus" :size="12" /> [ 添加技术栈 ]
          </button>
        </section>

        <!-- 作者社交：SidebarAuthor 的 author__social 数据源 -->
        <section class="settings-list">
          <p class="settings-subhead">// SOCIAL · 作者社交图标</p>
          <div v-if="site.social.length" class="settings-list__rows">
            <div
              v-for="(item, index) in site.social"
              :key="index"
              class="settings-list__row settings-list__row--social"
              :class="{
                'settings-list__row--social-image': item.type === 'image',
                'settings-list__row--dragging': draggingSocial === index,
                'settings-list__row--drop-target': dropTarget?.kind === 'social' && dropTarget.index === index,
              }"
              draggable="true"
              @dragstart="dragStart($event, index, 'social')"
              @dragover="dragOver($event, index, 'social')"
              @drop="drop($event, index, 'social')"
              @dragend="dragEnd"
            >
              <span class="settings-list__lead">
                <AppIcon name="ri-drag-move-2-line" :size="12" class="settings-list__grip" title="拖拽排序" />
                <span class="settings-list__no">[ {{ String(index + 1).padStart(2, '0') }} ]</span>
              </span>
              <select v-model="item.type" class="admin-select" aria-label="图标类型">
                <option value="link">链接图标</option>
                <option value="image">图片上传</option>
              </select>
              <input v-model="item.name" class="admin-input" placeholder="名称，如 GitHub" aria-label="社交名称" />
              <input
                v-if="item.type !== 'image'"
                v-model="item.url"
                class="admin-input"
                placeholder="https://…"
                aria-label="社交链接"
              />
              <div v-if="item.type === 'image'" class="social-icon-field" title="前台鼠标经过图标时展示这张图片">
                <img
                  v-if="item.image"
                  :src="item.image"
                  :alt="`${item.name} 悬停图片预览`"
                  class="social-icon-field__preview"
                />
                <span v-else class="social-icon-field__empty">[ NO_IMG ]</span>
                <label class="admin-btn admin-btn--sm avatar-upload__trigger">
                  <AppIcon name="ri-upload-2-line" :size="12" />
                  {{ uploadingSocial === index ? '上传中…' : '上传悬停图' }}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    class="avatar-upload__input"
                    :disabled="uploadingSocial === index"
                    @change="onSocialImageChange(index, $event)"
                  />
                </label>
              </div>
              <IconPicker v-model="item.icon" aria-label="选择社交图标" />
              <button
                type="button"
                class="admin-btn admin-btn--sm admin-btn--danger"
                title="移除"
                @click="removeSocial(index)"
              >
                <AppIcon name="ri-delete-bin-line" :size="12" />
              </button>
            </div>
          </div>
          <p v-else class="settings-list__empty">[ NO_SOCIAL ] 作者社交为空</p>
          <button type="button" class="admin-btn admin-btn--sm" @click="addSocial">
            <AppIcon name="plus" :size="12" /> [ 添加社交 ]
          </button>
        </section>
      </form>
    </AdminPanel>

    <AdminPanel title="个人资料设置" en="PROFILE" code="// UNIFIED SOURCE">
      <form class="settings-profile" @submit.prevent="save">
        <div class="admin-form-grid">
          <label class="admin-field">
            <span class="admin-field__label">NAME / 姓名</span>
            <input v-model="profile.name" class="admin-input" />
          </label>
          <div class="admin-field">
            <span class="admin-field__label">AVATAR / 头像</span>
            <div class="avatar-upload">
              <img v-if="profile.avatar" :src="profile.avatar" alt="头像预览" class="avatar-upload__preview" />
              <span v-else class="avatar-upload__empty">[ NO_AVATAR ]</span>
              <label class="admin-btn admin-btn--sm avatar-upload__trigger">
                <AppIcon name="ri-upload-2-line" :size="12" />
                {{ uploadingAvatar ? '上传中…' : '上传头像' }}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  class="avatar-upload__input"
                  :disabled="uploadingAvatar"
                  @change="onAvatarChange"
                />
              </label>
            </div>
            <span class="admin-field__hint">JPG / PNG / WebP / GIF，≤ 2MB；上传后点底部「保存配置」生效</span>
          </div>
          <label class="admin-field">
            <span class="admin-field__label">AGE / 年龄</span>
            <input v-model="profile.age" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">TITLE / 职位</span>
            <input v-model="profile.title" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">ROLE / 身份标签</span>
            <input v-model="profile.role" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">LOCATION / 所在地</span>
            <input v-model="profile.location" class="admin-input" />
          </label>

          <div class="admin-field admin-form-grid--full">
            <span class="admin-field__label">HOME / 家的坐标（足迹地图起点）</span>
            <CoordinatePicker
              v-model:longitude="profile.homeLongitude"
              v-model:latitude="profile.homeLatitude"
              placeholder="点击拾取家的坐标，或手动输入 经度,纬度"
            />
            <span class="admin-field__hint">留空则足迹地图不显示 HOME 标记；点击拾取可在地图上点选并自动解析地址</span>
          </div>

          <label class="admin-field">
            <span class="admin-field__label">EMAIL / 邮箱</span>
            <input v-model="profile.email" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">GITHUB / 地址</span>
            <input v-model="profile.github" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">PHONE / 电话</span>
            <input v-model="profile.phone" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">SIGNATURE / 签名</span>
            <input v-model="profile.signature" class="admin-input" />
          </label>
          <label class="admin-field admin-form-grid--full">
            <span class="admin-field__label">TAGS / 标签（顿号分隔）</span>
            <input v-model="tagsText" class="admin-input" />
          </label>
          <label class="admin-field admin-form-grid--full">
            <span class="admin-field__label">BIO / 简介</span>
            <textarea v-model="profile.bio" class="admin-textarea" />
          </label>
        </div>      </form>
    </AdminPanel>

    <AdminPanel title="品牌标识" en="BRANDING" code="// LOGO & FAVICON">
      <form class="settings-profile" @submit.prevent="save">
        <div class="admin-form-grid">
          <div v-for="field in brandFields" :key="field.key" class="admin-field admin-form-grid--full">
            <span class="admin-field__label">{{ field.label }}</span>
            <div class="brand-upload">
              <img
                v-if="brand[field.key]"
                :src="brand[field.key]"
                :alt="`${field.key} 预览`"
                class="brand-upload__preview"
                :class="{ 'brand-upload__preview--dark': field.dark, 'brand-upload__preview--icon': field.key === 'favicon' }"
              />
              <span v-else class="brand-upload__empty">[ NO_{{ field.key.toUpperCase() }} ]</span>
              <label class="admin-btn admin-btn--sm avatar-upload__trigger">
                <AppIcon name="ri-upload-2-line" :size="12" />
                {{ uploadingBrand === field.key ? '上传中…' : field.action }}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  class="avatar-upload__input"
                  :disabled="uploadingBrand === field.key"
                  @change="onBrandChange(field.key, $event)"
                />
              </label>
            </div>
            <span class="admin-field__hint">{{ field.hint }}</span>
          </div>
        </div>      </form>
    </AdminPanel>

    <AdminPanel title="AI 编写" en="AI WRITE" code="// API KEY & ENDPOINT">
      <form class="settings-profile" @submit.prevent="save">
        <div class="admin-form-grid">
          <label class="admin-field admin-form-grid--full">
            <span class="admin-field__label">API_KEY / 服务端密钥</span>
            <input
              v-model="aiSettings.apiKey"
              type="password"
              autocomplete="off"
              class="admin-input"
              :placeholder="siteData.admin.adminAiSettings.configured ? '已加密保存，留空保持不变' : '填写 OpenAI 兼容服务密钥'"
            />
            <span class="admin-field__hint">
              {{
                siteData.admin.adminAiSettings.configured
                  ? '[ READY ] 密钥已加密存入数据库，接口不会回传明文'
                  : '[ EMPTY ] 尚未配置密钥，编辑器 AI 功能不可用'
              }}
            </span>
          </label>
          <label class="admin-field">
            <span class="admin-field__label">BASE_URL / 接口地址</span>
            <input
              v-model="aiSettings.baseUrl"
              type="url"
              class="admin-input"
              placeholder="https://api.deepseek.com"
            />
            <span class="admin-field__hint">填写接口前缀（含版本号，如 https://api.wsark.cn/v1），系统按协议拼接对应端点</span>
          </label>
          <label class="admin-field">
            <span class="admin-field__label">PROTOCOL / 接口协议</span>
            <select v-model="aiSettings.protocol" class="admin-select">
              <option value="openai-response">OpenAI Responses（/responses）</option>
              <option value="openai">OpenAI Chat Completions（/chat/completions）</option>
              <option value="anthropic">Anthropic Messages（/messages）</option>
            </select>
            <span class="admin-field__hint">中转站一般用 Chat Completions；官方 DeepSeek / 百炼用 Responses</span>
          </label>
          <label class="admin-field">
            <span class="admin-field__label">MODEL / 模型</span>
            <input
              v-model="aiSettings.model"
              type="text"
              class="admin-input"
              placeholder="deepseek-chat"
            />
            <span class="admin-field__hint">对应服务商的模型名称</span>
          </label>
          <label class="admin-field admin-form-grid--full settings-ai-clear">
            <input v-model="aiSettings.clearApiKey" type="checkbox" class="settings-switch" />
            <span class="admin-field__label">清除已保存密钥（勾选后下一次保存会删除）</span>
          </label>
        </div>
      </form>
    </AdminPanel>

    <AdminPanel title="高德地图" en="AMAP CONFIG" code="// AMAP WEB SERVICE + JSAPI">
      <form class="settings-profile" @submit.prevent="save">
        <div class="admin-form-grid">
          <label class="admin-field admin-form-grid--full">
            <span class="admin-field__label">AMAP_KEY / 高德 Web 服务密钥</span>
            <input
              v-model="amapSettings.key"
              type="password"
              autocomplete="off"
              class="admin-input"
              :placeholder="siteData.admin.amapSettings.configured ? '已加密保存，留空保持不变' : '填写高德 Web 服务 API Key'"
            />
            <span class="admin-field__hint">
              {{
                siteData.admin.amapSettings.configured
                  ? '[ READY ] 密钥已加密存入数据库，接口不会回传明文'
                  : '[ EMPTY ] 尚未配置，访客 IP 不解析经纬度'
              }}
            </span>
          </label>
          <label class="admin-field admin-form-grid--full settings-ai-clear">
            <input v-model="amapSettings.clearKey" type="checkbox" class="settings-switch" />
            <span class="admin-field__label">清除已保存的 Web 服务密钥（勾选后下一次保存会删除）</span>
          </label>
          <label class="admin-field admin-form-grid--full">
            <span class="admin-field__label">AMAP_JSAPI_KEY / 浏览器端 JSAPI Key</span>
            <input
              v-model="amapSettings.jsapiKey"
              class="admin-input"
              placeholder="填写「Web 端 (JSAPI)」类型 Key，供坐标拾取组件加载地图"
            />
            <span class="admin-field__hint">坐标拾取组件使用；与上面的 Web 服务 Key 是两种不同服务平台，不能混用。需在高德控制台配置域名白名单。</span>
          </label>
          <label class="admin-field admin-form-grid--full">
            <span class="admin-field__label">AMAP_SECURITY_CODE / JSAPI 安全密钥</span>
            <input
              v-model="amapSettings.securityJsCode"
              class="admin-input"
              placeholder="与 JSAPI Key 配套的安全密钥（jscode）"
            />
            <span class="admin-field__hint">JSAPI 2.0 新申请的 Key 必须同时配置安全密钥，否则地图会加载失败。</span>
          </label>
          <p class="admin-field__hint admin-form-grid--full settings-geo-link">
            到 <a href="https://console.amap.com/dev/key/app" target="_blank" rel="noopener">高德开放平台</a>
            创建应用并分别申请「Web 服务 API」（访客 IP 定位）与「Web 端 (JSAPI)」（坐标拾取）类型 Key；密码框留空表示保持不变。
          </p>
        </div>
      </form>
    </AdminPanel>

    <div class="settings-grid">
      <AdminPanel
        v-for="(group, gi) in groups"
        :key="group.key"
        :title="group.label"
        :en="group.en"
        :code="`[ ${String(gi + 1).padStart(2, '0')} ]`"
      >
        <div class="settings-fields">
          <template v-for="item in group.items" :key="item.key">
            <div v-if="isItemVisible(group, item)" class="settings-field">
              <span class="settings-field__label">
                {{ item.label }}
                <i>// {{ item.key }}</i>
              </span>

              <input
                v-if="item.type === 'switch'"
                v-model="item.value"
                type="checkbox"
                class="settings-switch"
              />
              <input
                v-else-if="item.type === 'number'"
                v-model.number="item.value"
                type="number"
                :min="item.min ?? 1"
                :max="item.max ?? 20"
                class="admin-input"
              />
              <textarea
                v-else-if="item.type === 'textarea'"
                v-model="item.value as string"
                class="admin-textarea"
              />
              <select
                v-else-if="item.type === 'select'"
                v-model="item.value as string"
                class="admin-select"
              >
                <option v-for="option in item.options ?? []" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select>
              <input
                v-else-if="item.type === 'color'"
                v-model="item.value as string"
                type="color"
                class="settings-color"
              />
              <div v-else-if="item.type === 'image'" class="settings-image-field">
                <div class="settings-image-field__preview">
                  <img v-if="item.value" :src="String(item.value)" :alt="`${item.label} 预览`" />
                  <span v-else>[ NO_WATERMARK ]</span>
                </div>
                <div class="settings-image-field__actions">
                  <label class="admin-btn admin-btn--sm avatar-upload__trigger">
                    <AppIcon name="ri-upload-2-line" :size="12" />
                    {{ uploadingWatermark ? '上传中…' : '上传图片' }}
                    <input
                      class="avatar-upload__input"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      :disabled="uploadingWatermark"
                      @change="onWatermarkImageChange(item, $event)"
                    />
                  </label>
                  <button
                    v-if="item.value"
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--danger"
                    @click="item.value = ''"
                  >
                    [ 移除 ]
                  </button>
                </div>
              </div>
              <input
                v-else
                v-model="item.value as string"
                type="text"
                class="admin-input"
              />

              <span v-if="item.hint" class="settings-field__hint">{{ item.hint }}</span>
            </div>
          </template>
        </div>
      </AdminPanel>
    </div>

    <footer class="settings-save">
      <span class="settings-save__note">// SITE / PROFILE / BRAND / AI / DISPLAY / INTERACTION · 写入数据库</span>
      <button class="admin-btn" type="button" :disabled="saving" @click="reset">还原全部</button>
      <button class="admin-btn admin-btn--primary" type="button" :disabled="saving" @click="save">
        <AppIcon name="ri-check-line" :size="13" /> [ {{ saving ? '保存中' : '保存配置' }} ]
      </button>
    </footer>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

.settings-profile {
  padding: 16px 18px 18px;
}

.settings-ai-clear {
  flex-direction: row;
  align-items: center;
  gap: 10px;

  .admin-field__label {
    margin: 0;
  }
}

.settings-geo-link {
  a {
    color: var(--hud-red);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
}

/* 建站时间：原生时间选择器，原生图标隐藏，改用 HUD 硬边红色触发按钮 */
.settings-datetime {
  position: relative;
  display: flex;
  align-items: stretch;

  &__input {
    padding-right: 38px;

    &::-webkit-calendar-picker-indicator {
      width: 0;
      margin: 0;
      opacity: 0;
    }
  }

  &__trigger {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    display: inline-flex;
    width: 34px;
    align-items: center;
    justify-content: center;
    border: 0;
    border-left: 1px solid var(--hud-line-2);
    background: transparent;
    color: var(--hud-red);
    cursor: pointer;

    &:hover,
    &:focus-visible {
      outline: none;
      background: var(--hud-red);
      color: #fff;
    }
  }
}

/* 网站设置内的页脚信息分区标题：HUD 终端硬边分隔 */
.settings-subhead {
  margin: 4px 0 0;
  padding-top: 14px;
  border-top: 1px solid var(--hud-line);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--hud-red);
}

/* 技术栈 / 社交列表：编号 + 输入 + 图标选择器 + 删除，HUD 硬边行 */
.settings-list {
  margin-top: 14px;

  &__rows {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 10px;
  }

  &__row {
    display: grid;
    grid-template-columns: 70px minmax(0, 1fr) 170px 32px;
    align-items: center;
    gap: 8px;
    padding: 6px;
    border: 1px solid var(--hud-line-2);
    background-color: var(--hud-panel-2);
    cursor: grab;

    &:active {
      cursor: grabbing;
    }

    &--dragging {
      opacity: 0.45;
      outline: 1px dashed var(--hud-red);
      outline-offset: -1px;
    }

    &--drop-target {
      border-color: var(--hud-red);
      border-left-width: 3px;
    }

    &--social {
      /* 链接型：编号 / 类型 / 名称 / 链接 / 图标 / 删除，名称固定窄列，剩余宽度给链接 */
      grid-template-columns: 70px 92px 130px minmax(0, 1fr) 170px 32px;

      &-image {
        /* 图片型：编号 / 类型 / 名称 / 悬停图上传 / 图标 / 删除 */
        grid-template-columns: 70px 92px 130px minmax(0, 1fr) 170px 32px;
      }
    }

    @media (max-width: 900px) {
      grid-template-columns: 70px minmax(0, 1fr) 32px;

      &--social {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;

        .settings-list__lead {
          flex: 0 0 70px;
        }

        .admin-select {
          flex: 1 1 96px;
        }

        .admin-btn--danger {
          margin-left: auto;
        }

        .admin-input,
        .icon-picker,
        .social-icon-field {
          flex: 1 1 100%;
          min-width: 0;
        }
      }

      .icon-picker {
        grid-column: 2 / -1;
      }
    }
  }

  &__lead {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 2px;
  }

  &__grip {
    flex: none;
    color: var(--hud-sub);
    cursor: grab;

    &:active {
      cursor: grabbing;
    }
  }

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__empty {
    margin: 10px 0 0;
    padding: 18px;
    border: 1px dashed var(--hud-line-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    text-align: center;
    color: var(--hud-sub);
  }

  > .admin-btn {
    margin-top: 10px;
  }
}

.settings-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-top: 14px;
}

.settings-fields {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px;
}

.settings-field {
  display: flex;
  flex-direction: column;
  gap: 6px;

  &__label {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--hud-text);

    i {
      font-family: 'SFMono-Regular', Consolas, monospace;
      font-size: 9px;
      font-style: normal;
      font-weight: 400;
      color: var(--hud-sub);
    }
  }

  &__hint {
    font-size: 10px;
    color: var(--hud-sub);
  }
}

/* 水印图片上传：1px 硬边预览框，沿用后台按钮，不加圆角与阴影 */
.settings-image-field {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;

  &__preview {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 110px;
    height: 46px;
    border: 1px solid var(--hud-line-2);
    overflow: hidden;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);

    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
}

.settings-color {
  width: 60px;
  height: 30px;
  padding: 2px;
  border: 1px solid var(--hud-line-2);
  border-radius: 0;
  background: var(--hud-panel-2);
  cursor: pointer;

  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
  }
}

.settings-switch {
  appearance: none;
  position: relative;
  width: 38px;
  height: 20px;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-panel-2);
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;

  &::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 12px;
    height: 12px;
    background: var(--hud-sub);
    transition: transform 0.15s ease, background-color 0.15s ease;
  }

  &:checked {
    border-color: var(--hud-red);
    background: var(--hud-red);

    &::after {
      transform: translateX(18px);
      background: #fff;
    }
  }

  &:focus-visible {
    outline: 2px solid var(--hud-red);
    outline-offset: 2px;
  }
}

.settings-save {
  position: sticky;
  /* 高于面板内容（z-index:1），低于弹窗 600 / 图标选择器与提示 700 */
  z-index: 10;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-panel);

  &__note {
    margin-right: auto;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
  }
}

/* 悬停图片上传控件：与硬边输入框等高，图片在框内等比 contain */
.social-icon-field {
  display: flex;
  min-width: 0;
  height: 32px;
  align-items: center;
  gap: 8px;
  padding: 3px 6px;
  border: 1px solid var(--hud-line-2);
  background-color: var(--hud-panel);

  &__preview {
    display: block;
    flex: none;
    width: 22px;
    height: 22px;
    object-fit: contain;
  }

  &__empty {
    flex: 1;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
  }
}

.brand-upload {
  display: flex;
  min-height: 56px;
  align-items: center;
  gap: 12px;
  padding: 6px;
  border: 1px solid var(--hud-line-2);

  &__preview,
  &__empty {
    flex: none;
    width: 132px;
    height: 44px;
  }

  &__preview {
    border: 1px solid var(--hud-line-2);
    object-fit: contain;
    background: var(--hud-panel-2);

    /* 深色 logo 用暗底预览，否则白色字看不见 */
    &--dark {
      background: #131417;
    }

    &--icon {
      width: 44px;
    }
  }

  &__empty {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px dashed var(--hud-line-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
  }
}

.avatar-upload {
  display: flex;
  min-height: 56px;
  align-items: center;
  gap: 12px;
  padding: 6px;
  border: 1px solid var(--hud-line-2);

  &__preview,
  &__empty {
    flex: none;
    width: 44px;
    height: 44px;
  }

  &__preview {
    border: 1px solid var(--hud-line-2);
    object-fit: cover;
    background: var(--hud-panel-2);
  }

  &__empty {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px dashed var(--hud-line-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
  }

  &__trigger {
    position: relative;
    overflow: hidden;
    cursor: pointer;

    &:focus-within {
      border-color: var(--hud-red);
      color: var(--hud-red);
    }
  }

  &__input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }
}

.home-bg-upload {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;

  &__item {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 10px;
    padding: 8px;
    border: 1px solid var(--hud-line-2);
  }

  &__preview {
    display: inline-flex;
    flex: none;
    width: 120px;
    height: 68px;
    align-items: center;
    justify-content: center;
    border: 1px dashed var(--hud-line-2);
    background: var(--hud-panel-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
    overflow: hidden;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__meta {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 5px;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
}

@media (max-width: 640px) {
  .home-bg-upload {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 900px) {
  .settings-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 640px) {
  .settings-save {
    flex-wrap: wrap;

    &__note {
      width: 100%;
      margin-bottom: 4px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .settings-switch,
  .settings-switch::after {
    transition: none;
  }
}
</style>
