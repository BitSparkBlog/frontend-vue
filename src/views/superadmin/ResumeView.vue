<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed } from 'vue';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { loadSection, siteData } from '@/stores/siteState';
import { saveResumeRequest } from '@/api/site';

/* section 数据在 onMounted 异步写入，setup 阶段读到的是空对象，必须用 computed 跟随并兜底 */
const resume = computed(() => siteData.resumeData);
const skills = computed(() => resume.value?.skills ?? []);
const advantages = computed(() => resume.value?.advantages ?? []);
const workExperience = computed(() => resume.value?.workExperience ?? []);

/* 技能：把 "Vue3(95%)" 拆成可表格化字段 */
const skillSource = computed(() =>
  skills.value.map((s, i) => {
    const m = /^(.*)\((\d+)%\)$/.exec(s);
    return { id: i + 1, name: m?.[1] ?? s, level: m?.[2] ?? '0' };
  })
);
const skillColumns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'name', label: '技能', width: '200px' },
  { key: 'level', label: '熟练度', width: '100px', kind: 'num' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const skillFields = [
  { key: 'name', label: 'NAME / 技能名', placeholder: '如 Vue3' },
  { key: 'level', label: 'LEVEL / 熟练度', kind: 'number' as const },
];

const advantageSource = computed(() => advantages.value.map((text, i) => ({ id: i + 1, text })));
const advantageColumns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'text', label: '优势描述' },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const advantageFields = [{ key: 'text', label: 'TEXT / 优势', kind: 'textarea' as const, placeholder: '个人优势…' }];

const workSource = computed(() =>
  workExperience.value.map((w, i) => ({
    id: i + 1,
    company: w.company,
    position: w.position,
    period: w.period,
    duties: (w.responsibilities ?? []).join('；'),
  }))
);
const workColumns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'company', label: '公司', width: '180px' },
  { key: 'position', label: '职位', width: '180px' },
  { key: 'period', label: '时间', width: '150px', kind: 'mono' as const },
  { key: 'duties', label: '职责', kind: 'truncate' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const workFields = [
  { key: 'company', label: 'COMPANY / 公司', placeholder: '公司名称' },
  { key: 'position', label: 'POSITION / 职位', placeholder: '职位' },
  { key: 'period', label: 'PERIOD / 时间', placeholder: 'YYYY.MM - YYYY.MM' },
  { key: 'duties', label: 'DUTIES / 职责', kind: 'textarea' as const, placeholder: '主要职责，用；分隔' },
];

const { show } = useAdminToast();

/** 保存后刷新后台与前台简历数据源，保证表格和 /resume 展示一致 */
async function refreshResume() {
  await Promise.all([loadSection('admin', 'resume'), loadSection('site', 'resume')]);
}

/** 表格行 → 原始技能字符串：Vue3 + 95 → "Vue3(95%)" */
async function persistSkills(rows: Record<string, unknown>[]) {
  const values = rows
    .map((row) => {
      const name = String(row.name ?? '').trim();
      if (!name) return '';
      const level = Math.max(0, Math.min(100, Number(row.level) || 0));
      return `${name}(${level}%)`;
    })
    .filter(Boolean);
  await saveResumeRequest({ skills: values });
  await refreshResume();
  show('已保存到数据库');
}

/** 表格行 → 纯字符串数组 */
async function persistAdvantages(rows: Record<string, unknown>[]) {
  const values = rows.map((row) => String(row.text ?? '').trim()).filter(Boolean);
  await saveResumeRequest({ advantages: values });
  await refreshResume();
  show('已保存到数据库');
}

/** 表格行 → 工作经历对象，duties 用「；」拆回 responsibilities 数组 */
async function persistWork(rows: Record<string, unknown>[]) {
  const values = rows
    .map((row) => ({
      company: String(row.company ?? '').trim(),
      position: String(row.position ?? '').trim(),
      period: String(row.period ?? '').trim(),
      responsibilities: String(row.duties ?? '')
        .split(/[；;]/)
        .map((s) => s.trim())
        .filter(Boolean),
    }))
    .filter((item) => item.company !== '');
  await saveResumeRequest({ workExperience: values });
  await refreshResume();
  show('已保存到数据库');
}

useSection('admin/resume');
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// FRONTEND_MODULE [ RESUME ]</p>
        <h1 class="admin-page__title">简历管理</h1>
        <p class="admin-page__desc">维护技能、优势与工作经历；个人信息请在「系统设置 - 个人资料设置」中编辑</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ skills.length }} ] SKILLS</span>
        <span>[ {{ workExperience.length }} ] JOBS</span>
      </div>
    </header>

    <div class="resume-stack">
      <AdminCrudView
        bare
        panel-title="技能清单"
        panel-en="SKILL_LIST"
        create-label="添加技能"
        search-placeholder="搜索技能…"
        :columns="skillColumns"
        :fields="skillFields"
        :search-keys="['name']"
        :source="skillSource"
        :on-persist="persistSkills"
      />
      <AdminCrudView
        bare
        panel-title="个人优势"
        panel-en="ADVANTAGES"
        create-label="添加优势"
        search-placeholder="搜索优势…"
        :columns="advantageColumns"
        :fields="advantageFields"
        :search-keys="['text']"
        :source="advantageSource"
        :on-persist="persistAdvantages"
      />
      <AdminCrudView
        bare
        panel-title="工作经历"
        panel-en="WORK_EXPERIENCE"
        create-label="添加经历"
        search-placeholder="搜索公司或职位…"
        :columns="workColumns"
        :fields="workFields"
        :search-keys="['company', 'position', 'duties']"
        :source="workSource"
        :on-persist="persistWork"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

.resume-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
</style>
