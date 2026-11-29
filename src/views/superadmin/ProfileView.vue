<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed } from 'vue';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { getGoalList, getProjectList } from '@/data';

// 站点数据在挂载后异步写入，必须用 computed 跟随，setup 快照会停在空值
const goalList = computed(() => getGoalList());
const projectList = computed(() => getProjectList());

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

useSection('admin/profile');
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// FRONTEND_MODULE [ ABOUT_ME ]</p>
        <h1 class="admin-page__title">关于我管理</h1>
        <p class="admin-page__desc">维护年度目标与项目展示；个人资料请在「系统设置 - 个人资料设置」中编辑</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ projectList.items?.length ?? 0 }} ] PROJECTS</span>
        <span>[ {{ goalList.length }} ] GOALS</span>
      </div>
    </header>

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
        :source="((projectList.items ?? []) as unknown as Record<string, unknown>[])"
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
</style>
