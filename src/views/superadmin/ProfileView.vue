<script setup lang="ts">
import { reactive } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { getMyInfoOne, getMyInfoTwo, getMbti, getGoalList, getProjectList } from '@/data';

const { show } = useAdminToast();
const myInfoOne = getMyInfoOne();
const myInfoTwo = getMyInfoTwo();
const mbti = getMbti();
const goalList = getGoalList();
const projectList = getProjectList();

/* 个人资料：浅拷贝成可编辑表单 */
const profile = reactive({
  name: myInfoOne.name,
  signature: myInfoOne.signature,
  title: myInfoTwo.title,
  mbtiType: mbti.type,
  mbtiTitle: mbti.title,
  bio: myInfoTwo.paragraphs.join('\n'),
  tags: myInfoOne.tags.join('、'),
});

function saveProfile() {
  show('个人资料已保存');
}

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
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// FRONTEND_MODULE [ ABOUT_ME ]</p>
        <h1 class="admin-page__title">关于我管理</h1>
        <p class="admin-page__desc">维护个人资料、性格标签、目标与项目展示</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ projectList.items.length }} ] PROJECTS</span>
        <span>[ {{ goalList.length }} ] GOALS</span>
      </div>
    </header>

    <AdminPanel title="个人资料" en="PROFILE_BASE" code="// EDITABLE">
      <form class="profile-form" @submit.prevent="saveProfile">
        <div class="admin-form-grid">
          <label class="admin-field">
            <span class="admin-field__label">NAME / 昵称</span>
            <input v-model="profile.name" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">SIGNATURE / 签名</span>
            <input v-model="profile.signature" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">TITLE / 标题</span>
            <input v-model="profile.title" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">MBTI / 类型</span>
            <input v-model="profile.mbtiType" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">MBTI / 名称</span>
            <input v-model="profile.mbtiTitle" class="admin-input" />
          </label>
          <label class="admin-field">
            <span class="admin-field__label">TAGS / 标签（顿号分隔）</span>
            <input v-model="profile.tags" class="admin-input" />
          </label>
          <label class="admin-field admin-form-grid--full">
            <span class="admin-field__label">BIO / 简介（换行分段）</span>
            <textarea v-model="profile.bio" class="admin-textarea" />
          </label>
        </div>
        <div class="profile-form__foot">
          <button class="admin-btn admin-btn--primary" type="submit">
            <AppIcon name="ri-save-line" :size="13" /> [ 保存资料 ]
          </button>
        </div>
      </form>
    </AdminPanel>

    <div class="profile-stack">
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
        :source="(projectList.items as unknown as Record<string, unknown>[])"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

.profile-form {
  padding: 16px 18px 0;

  &__foot {
    display: flex;
    justify-content: flex-end;
    padding: 14px 0 18px;
  }
}
.profile-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
</style>
