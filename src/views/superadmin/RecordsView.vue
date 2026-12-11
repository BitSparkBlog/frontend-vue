<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { loadSection } from '@/stores/siteState';
import { syncResourceRequest } from '@/api/site';
import { recordList } from '@/data/data';

const columns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'content', label: '内容', kind: 'truncate' as const },
  { key: 'images', label: '图片', width: '80px', kind: 'images' as const },
  { key: 'mood', label: '心情', width: '70px' },
  { key: 'location', label: '坐标位置', width: '180px', kind: 'truncate' as const },
  { key: 'likeCount', label: '点赞', width: '70px', kind: 'num' as const },
  { key: 'createTime', label: '时间', width: '150px', kind: 'mono' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const fields = [
  { key: 'content', label: 'CONTENT / 闪念内容', kind: 'textarea' as const, placeholder: '记录这一刻的想法…' },
  { key: 'images', label: 'IMAGES / 图片', kind: 'images' as const, uploadType: 'record' },
  { key: 'mood', label: 'MOOD / 心情', placeholder: '如 😀' },
  {
    key: 'location',
    label: 'LOCATION / 坐标位置',
    kind: 'coordinate' as const,
    placeholder: '点击地图拾取，或填写「经度,纬度」',
  },
  { key: 'likeCount', label: 'LIKES / 点赞数', kind: 'number' as const },
  { key: 'createTime', label: 'TIME / 时间', placeholder: 'YYYY-MM-DD HH:mm:ss' },
];


const { show } = useAdminToast();

/** 整表同步到数据库，保存后刷新后台数据源 */
async function persistRows(rows: Record<string, unknown>[]) {
  await syncResourceRequest('record', rows);
  await Promise.all([loadSection('site', 'record'), loadSection('admin', 'records')]);
  show('已保存到数据库');
}

useSection('admin/records');
</script>

<template>
  <AdminCrudView
    eyebrow="// FRONTEND_MODULE [ RECORDS ]"
    title="闪念管理"
    desc="维护前台闪念页的短内容、心情与坐标位置"
    code="RECORD"
    panel-title="闪念列表"
    panel-en="RECORD_STREAM"
    create-label="发布闪念"
    search-placeholder="搜索内容、位置或心情…"
    :columns="columns"
    :fields="fields"
    :search-keys="['content', 'location', 'mood']"
    :source="(recordList as unknown as Record<string, unknown>[])"
    :on-persist="persistRows"
  />
</template>
