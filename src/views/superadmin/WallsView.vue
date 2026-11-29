<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { loadSection } from '@/stores/siteState';
import { syncResourceRequest } from '@/api/site';
import { wallList } from '@/data/data';

const columns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'name', label: '昵称', width: '130px' },
  { key: 'content', label: '留言内容', kind: 'truncate' as const },
  { key: 'address', label: '归属地', width: '130px' },
  { key: 'createTime', label: '时间', width: '150px', kind: 'mono' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const fields = [
  { key: 'name', label: 'NAME / 昵称', placeholder: '访客昵称' },
  { key: 'content', label: 'CONTENT / 留言', kind: 'textarea' as const, placeholder: '留言内容…' },
  { key: 'address', label: 'ADDRESS / 归属地', placeholder: '如 四川 成都' },
  { key: 'createTime', label: 'TIME / 时间', placeholder: 'YYYY-MM-DD HH:mm:ss' },
];


const { show } = useAdminToast();

/** 整表同步到数据库，保存后刷新后台数据源 */
async function persistRows(rows: Record<string, unknown>[]) {
  await syncResourceRequest('wall', rows);
  await Promise.all([loadSection('site', 'wall'), loadSection('admin', 'wall')]);
  show('已保存到数据库');
}

useSection('admin/wall');
</script>

<template>
  <AdminCrudView
    eyebrow="// FRONTEND_MODULE [ WALL ]"
    title="留言墙管理"
    desc="维护留言墙展示的访客留言"
    code="WALL"
    panel-title="留言列表"
    panel-en="WALL_MESSAGES"
    create-label="添加留言"
    search-placeholder="搜索昵称、内容或归属地…"
    :columns="columns"
    :fields="fields"
    :search-keys="['name', 'content', 'address']"
    :source="(wallList as unknown as Record<string, unknown>[])"
    :on-persist="persistRows"
  />
</template>
