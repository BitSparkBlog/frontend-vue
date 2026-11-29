<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, reactive, ref, watch } from 'vue';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AppIcon from '@/components/common/AppIcon.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { loadSection } from '@/stores/siteState';
import { saveAboutRequest, uploadImageRequest } from '@/api/site';
import {
  getCharacterList,
  getGoalList,
  getMapMarkers,
  getMyInfoTwo,
  getMbti,
  getProjectList,
} from '@/data';

// 站点数据在挂载后异步写入，必须用 computed 跟随，setup 快照会停在空值
const infoTwo = computed(() => getMyInfoTwo() ?? {});
const characterList = computed(() => getCharacterList() ?? []);
const mbti = computed(() => getMbti() ?? {});
const goalList = computed(() => getGoalList() ?? []);
const projectList = computed(() => getProjectList() ?? { categories: [], items: [] });
const mapMarkers = computed(() => getMapMarkers() ?? []);

const { show } = useAdminToast();
const saving = ref(false);

/** 保存后刷新前台 about 数据源，保证 /my 与后台一致 */
async function refreshAbout() {
  await loadSection('site', 'my');
}

async function persistList(key: string, rows: unknown) {
  saving.value = true;
  try {
    await saveAboutRequest({ [key]: rows });
    await refreshAbout();
    show('已保存到数据库');
  } catch (error) {
    show(error instanceof Error ? error.message : '保存失败，请重试');
  } finally {
    saving.value = false;
  }
}

async function persistProjects(rows: Record<string, unknown>[]) {
  const categories = Array.from(
    new Set([
      ...projectList.value.categories,
      ...rows.map((row) => String(row.category ?? '').trim()),
    ].filter(Boolean))
  );
  await saveAboutRequest({ projectList: { categories, items: rows } });
  await refreshAbout();
}

/** 地图坐标在 /my 使用 value:[lng,lat]，后台表格拆成两个数字列便于编辑 */
const mapRows = computed(() =>
  mapMarkers.value.map((marker, index) => ({
    id: String((marker as unknown as { id?: string }).id ?? index),
    name: marker.name,
    lng: marker.value?.[0] ?? '',
    lat: marker.value?.[1] ?? '',
    desc: marker.desc ?? '',
  })) as unknown as Record<string, unknown>[]
);

async function persistMap(rows: Record<string, unknown>[]) {
  const markers = rows
    .map((row, index) => ({
      id: String(row.id ?? index),
      name: String(row.name ?? '').trim(),
      value: [Number(row.lng) || 0, Number(row.lat) || 0],
      desc: String(row.desc ?? '').trim(),
    }))
    .filter((marker) => marker.name !== '');
  await persistList('mapMarkers', markers);
}

/* ---------------- 关于我简介 ---------------- */
const introForm = reactive({ title: '', paragraphs: '' });
watch(
  infoTwo,
  (value) => {
    introForm.title = value.title ?? '';
    introForm.paragraphs = (value.paragraphs ?? []).join('\n');
  },
  { immediate: true, deep: true }
);

async function saveIntro() {
  const paragraphs = introForm.paragraphs
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  await persistList('infoTwo', {
    title: introForm.title.trim(),
    paragraphs,
    stats: infoTwo.value.stats ?? [],
  });
}

/* ---------------- MBTI ---------------- */
const mbtiForm = reactive({ type: '', title: '', desc: '', image: '' });
watch(
  mbti,
  (value) => {
    mbtiForm.type = value.type ?? '';
    mbtiForm.title = value.title ?? '';
    mbtiForm.desc = value.desc ?? '';
    mbtiForm.image = value.image ?? '';
  },
  { immediate: true, deep: true }
);

async function onMbtiImage(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const result = await uploadImageRequest('photo', file);
    mbtiForm.image = result.url;
    show('图片已上传，点击保存后生效');
  } catch (error) {
    show(error instanceof Error ? error.message : '图片上传失败');
  } finally {
    input.value = '';
  }
}

async function saveMbti() {
  if (!mbtiForm.type.trim()) return show('MBTI 类型不能为空');
  await persistList('mbti', { ...mbtiForm });
}

/* ---------------- 表格列与字段 ---------------- */
const characterColumns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'name', label: '特征', width: '180px' },
  { key: 'value', label: '数值', width: '90px', kind: 'num' as const },
  { key: 'color', label: '颜色', width: '180px', kind: 'color' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const characterFields = [
  { key: 'name', label: 'NAME / 特征', placeholder: '如 专注' },
  { key: 'value', label: 'VALUE / 数值', kind: 'number' as const },
  { key: 'color', label: 'COLOR / 颜色', kind: 'color' as const, placeholder: 'var(--hud-red)' },
];

const goalColumns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'title', label: '目标', width: '220px' },
  { key: 'desc', label: '说明', kind: 'truncate' as const },
  { key: 'progress', label: '进度', width: '90px', kind: 'num' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const goalFields = [
  { key: 'title', label: 'TITLE / 目标', placeholder: '目标名称' },
  { key: 'desc', label: 'DESC / 说明', placeholder: '进度说明' },
  { key: 'progress', label: 'PROGRESS / 进度', kind: 'number' as const },
];

const projectColumns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'name', label: '项目', width: '180px' },
  { key: 'category', label: '分类', width: '120px' },
  { key: 'desc', label: '描述', kind: 'truncate' as const },
  { key: 'url', label: '链接', width: '120px', kind: 'mono' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const projectFields = [
  { key: 'name', label: 'NAME / 项目名', placeholder: '项目名称' },
  { key: 'category', label: 'CATEGORY / 分类', placeholder: '如 Web 应用' },
  { key: 'desc', label: 'DESC / 描述', placeholder: '一句话描述' },
  { key: 'url', label: 'LINK / 链接', placeholder: 'https://' },
];

const mapColumns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'name', label: '地点', width: '160px' },
  { key: 'lng', label: '经度', width: '110px', kind: 'num' as const },
  { key: 'lat', label: '纬度', width: '110px', kind: 'num' as const },
  { key: 'desc', label: '说明', kind: 'truncate' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const mapFields = [
  { key: 'name', label: 'NAME / 地点', placeholder: '城市或地点名' },
  { key: 'lng', label: 'LNG / 经度', kind: 'number' as const },
  { key: 'lat', label: 'LAT / 纬度', kind: 'number' as const },
  { key: 'desc', label: 'DESC / 说明', placeholder: '一句话说明' },
];

useSection('admin/profile');
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// FRONTEND_MODULE [ ABOUT_ME ]</p>
        <h1 class="admin-page__title">关于我管理</h1>
        <p class="admin-page__desc">维护前台 /my 页面内容；个人基础资料请在「系统设置 - 个人资料设置」中编辑</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ projectList.items?.length ?? 0 }} ] PROJECTS</span>
        <span>[ {{ goalList.length }} ] GOALS</span>
      </div>
    </header>

    <div class="profile-stack">
      <!-- 关于我简介 -->
      <AdminPanel title="关于我简介" en="ABOUT_INTRO" :count="introForm.paragraphs ? 1 : 0">
        <div class="about-form">
          <label class="admin-field">
            <span class="admin-field__label">TITLE / 标题</span>
            <input v-model="introForm.title" class="admin-input" placeholder="关于我" />
          </label>
          <label class="admin-field admin-form-grid--full">
            <span class="admin-field__label">PARAGRAPHS / 段落（每行一段）</span>
            <textarea
              v-model="introForm.paragraphs"
              class="admin-textarea"
              rows="5"
              placeholder="写下关于你的介绍…"
            />
          </label>
          <div class="about-form__actions">
            <button class="admin-btn admin-btn--sm admin-btn--primary" :disabled="saving" @click="saveIntro">
              保存简介
            </button>
          </div>
        </div>
      </AdminPanel>

      <!-- MBTI -->
      <AdminPanel title="MBTI 指标" en="MBTI_PROFILE" :count="mbtiForm.type ? 1 : 0">
        <div class="about-form">
          <label class="admin-field">
            <span class="admin-field__label">TYPE / 类型</span>
            <input v-model="mbtiForm.type" class="admin-input" placeholder="如 ENFJ" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">TITLE / 称号</span>
            <input v-model="mbtiForm.title" class="admin-input" placeholder="如 主人公" />
          </label>
          <label class="admin-field admin-form-grid--full">
            <span class="admin-field__label">DESC / 说明</span>
            <textarea v-model="mbtiForm.desc" class="admin-textarea" rows="3" placeholder="性格说明" />
          </label>
          <div class="admin-field admin-form-grid--full">
            <span class="admin-field__label">IMAGE / 图片</span>
            <div class="about-form__image">
              <img v-if="mbtiForm.image" :src="mbtiForm.image" alt="MBTI 预览" class="about-form__preview" />
              <span v-else class="about-form__placeholder">[ NO_IMAGE ]</span>
              <label class="admin-btn admin-btn--sm">
                <AppIcon name="ri-upload-2-line" :size="12" /> 上传图片
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="about-form__file" @change="onMbtiImage" />
              </label>
            </div>
          </div>
          <div class="about-form__actions">
            <button class="admin-btn admin-btn--sm admin-btn--primary" :disabled="saving" @click="saveMbti">
              保存 MBTI
            </button>
          </div>
        </div>
      </AdminPanel>

      <AdminCrudView
        bare
        panel-title="性格特征"
        panel-en="CHARACTER_LIST"
        create-label="添加特征"
        search-placeholder="搜索特征…"
        :columns="characterColumns"
        :fields="characterFields"
        :search-keys="['name']"
        :source="(characterList as unknown as Record<string, unknown>[])"
        :on-persist="(rows) => persistList('characterList', rows)"
      />
      <AdminCrudView
        bare
        panel-title="年度目标"
        panel-en="GOAL_LIST"
        create-label="添加目标"
        search-placeholder="搜索目标…"
        :columns="goalColumns"
        :fields="goalFields"
        :search-keys="['title', 'desc']"
        :source="(goalList as unknown as Record<string, unknown>[])"
        :on-persist="(rows) => persistList('goalList', rows)"
      />
      <AdminCrudView
        bare
        panel-title="项目展示"
        panel-en="PROJECT_SHOWCASE"
        create-label="添加项目"
        search-placeholder="搜索项目…"
        :columns="projectColumns"
        :fields="projectFields"
        :search-keys="['name', 'category', 'desc']"
        :source="((projectList.items ?? []) as unknown as Record<string, unknown>[])"
        :on-persist="persistProjects"
      />
      <AdminCrudView
        bare
        panel-title="地图坐标"
        panel-en="MAP_MARKERS"
        create-label="添加地点"
        search-placeholder="搜索地点…"
        :columns="mapColumns"
        :fields="mapFields"
        :search-keys="['name', 'desc']"
        :source="mapRows"
        :on-persist="persistMap"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

.profile-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.about-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  padding: 16px 18px 18px;

  @media (max-width: 767px) {
    grid-template-columns: minmax(0, 1fr);
  }

  &__actions {
    grid-column: 1 / -1;
    display: flex;
    justify-content: flex-end;
  }

  &__image {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin-top: 8px;
  }

  &__preview {
    width: 72px;
    height: 72px;
    object-fit: cover;
    border: 1px solid var(--hud-line-2);
  }

  &__placeholder {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }

  &__file {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }
}

.admin-form-grid--full {
  grid-column: 1 / -1;
}
</style>
