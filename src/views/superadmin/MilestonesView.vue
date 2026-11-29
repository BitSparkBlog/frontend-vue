<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { milestoneList } from '@/data/data';

const columns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'title', label: '里程碑', width: '200px' },
  { key: 'tag', label: '标签', width: '90px' },
  { key: 'date', label: '日期', width: '110px', kind: 'mono' as const },
  { key: 'description', label: '描述', kind: 'truncate' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const fields = [
  { key: 'title', label: 'TITLE / 里程碑', placeholder: '里程碑标题' },
  { key: 'tag', label: 'TAG / 标签', placeholder: '如 成长、职场' },
  { key: 'date', label: 'DATE / 日期', placeholder: 'YYYY-MM-DD' },
  { key: 'description', label: 'DESC / 描述', kind: 'textarea' as const, placeholder: '这一刻的意义…' },
];

useSection('admin/milestones');
</script>

<template>
  <AdminCrudView
    eyebrow="// FRONTEND_MODULE [ MILESTONE ]"
    title="里程碑管理"
    desc="维护成长日志中的关键节点"
    code="MILESTONE"
    panel-title="里程碑列表"
    panel-en="MILESTONE_LOG"
    create-label="添加里程碑"
    search-placeholder="搜索标题、标签或描述…"
    :columns="columns"
    :fields="fields"
    :search-keys="['title', 'tag', 'description']"
    :source="(milestoneList as unknown as Record<string, unknown>[])"
  />
</template>
