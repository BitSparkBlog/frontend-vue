<script setup lang="ts">
import { reactive } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { resumeData } from '@/mock';

const { show } = useAdminToast();

const personal = reactive({
  name: resumeData.personalInfo.name,
  title: resumeData.personalInfo.title,
  age: resumeData.personalInfo.age,
  location: resumeData.personalInfo.location,
  email: resumeData.personalInfo.contact.email,
  github: resumeData.personalInfo.contact.github,
});

function savePersonal() {
  show('简历基本信息已保存（mock）');
}

/* 技能：把 "Vue3(95%)" 拆成可表格化字段 */
const skillSource = resumeData.skills.map((s, i) => {
  const m = /^(.*)\((\d+)%\)$/.exec(s);
  return { id: i + 1, name: m?.[1] ?? s, level: m?.[2] ?? '0' };
});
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

const advantageSource = resumeData.advantages.map((text, i) => ({ id: i + 1, text }));
const advantageColumns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'text', label: '优势描述' },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const advantageFields = [{ key: 'text', label: 'TEXT / 优势', kind: 'textarea' as const, placeholder: '个人优势…' }];

const workSource = resumeData.workExperience.map((w, i) => ({
  id: i + 1,
  company: w.company,
  position: w.position,
  period: w.period,
  duties: w.responsibilities.join('；'),
}));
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
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// FRONTEND_MODULE [ RESUME ]</p>
        <h1 class="admin-page__title">简历管理</h1>
        <p class="admin-page__desc">维护简历页的基本信息、技能、优势与工作经历</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ resumeData.skills.length }} ] SKILLS</span>
        <span>[ {{ resumeData.workExperience.length }} ] JOBS</span>
      </div>
    </header>

    <AdminPanel title="基本信息" en="RESUME_BASE" code="// EDITABLE">
      <form class="resume-form" @submit.prevent="savePersonal">
        <div class="admin-form-grid">
          <label class="admin-field">
            <span class="admin-field__label">NAME / 姓名</span>
            <input v-model="personal.name" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">TITLE / 职位</span>
            <input v-model="personal.title" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">AGE / 年龄</span>
            <input v-model="personal.age" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">LOCATION / 所在地</span>
            <input v-model="personal.location" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">EMAIL / 邮箱</span>
            <input v-model="personal.email" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">GITHUB / 地址</span>
            <input v-model="personal.github" class="admin-input" />
          </label>
        </div>
        <div class="resume-form__foot">
          <button class="admin-btn admin-btn--primary" type="submit">
            <AppIcon name="ri-save-line" :size="13" /> [ 保存信息 ]
          </button>
        </div>
      </form>
    </AdminPanel>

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
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
@import '@/styles/admin-page';

.resume-form {
  padding: 16px 18px 0;

  &__foot {
    display: flex;
    justify-content: flex-end;
    padding: 14px 0 18px;
  }
}
.resume-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
</style>
