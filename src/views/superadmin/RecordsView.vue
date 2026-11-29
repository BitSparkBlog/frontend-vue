<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { recordList } from '@/data/data';

const columns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'content', label: '内容', kind: 'truncate' as const },
  { key: 'mood', label: '心情', width: '70px' },
  { key: 'location', label: '位置', width: '120px' },
  { key: 'likeCount', label: '点赞', width: '70px', kind: 'num' as const },
  { key: 'createTime', label: '时间', width: '150px', kind: 'mono' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const fields = [
  { key: 'content', label: 'CONTENT / 闪念内容', kind: 'textarea' as const, placeholder: '记录这一刻的想法…' },
  { key: 'mood', label: 'MOOD / 心情', placeholder: '如 😀' },
  { key: 'location', label: 'LOCATION / 位置', placeholder: '如 广东 深圳' },
  { key: 'likeCount', label: 'LIKES / 点赞数', kind: 'number' as const },
  { key: 'createTime', label: 'TIME / 时间', placeholder: 'YYYY-MM-DD HH:mm:ss' },
];

useSection('admin/records');
</script>

<template>
  <AdminCrudView
    eyebrow="// FRONTEND_MODULE [ RECORDS ]"
    title="闪念管理"
    desc="维护前台闪念页的短内容、心情与位置"
    code="RECORD"
    panel-title="闪念列表"
    panel-en="RECORD_STREAM"
    create-label="发布闪念"
    search-placeholder="搜索内容、位置或心情…"
    :columns="columns"
    :fields="fields"
    :search-keys="['content', 'location', 'mood']"
    :source="(recordList as unknown as Record<string, unknown>[])"
  />
</template>
