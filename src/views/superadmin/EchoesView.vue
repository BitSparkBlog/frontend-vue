<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { loadSection } from '@/stores/siteState';
import { syncResourceRequest } from '@/api/site';
import { echoList } from '@/data/data';

const columns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'nickname', label: '昵称', width: '130px' },
  { key: 'content', label: '内容', kind: 'truncate' as const },
  { key: 'articleTitle', label: '来源文章', width: '200px', kind: 'truncate' as const },
  { key: 'createTime', label: '时间', width: '150px', kind: 'mono' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const fields = [
  { key: 'nickname', label: 'NICKNAME / 昵称', placeholder: '访客昵称' },
  { key: 'content', label: 'CONTENT / 内容', kind: 'textarea' as const, placeholder: '回声内容…' },
  { key: 'articleTitle', label: 'ARTICLE / 来源文章', placeholder: '文章标题' },
  { key: 'createTime', label: 'TIME / 时间', placeholder: 'YYYY-MM-DD HH:mm:ss' },
];


const { show } = useAdminToast();

/** 整表同步到数据库，保存后刷新后台数据源 */
async function persistRows(rows: Record<string, unknown>[]) {
  await syncResourceRequest('echo', rows);
  await Promise.all([loadSection('site', 'echoes'), loadSection('admin', 'echoes')]);
  show('已保存到数据库');
}

useSection('admin/echoes');
</script>

<template>
  <AdminCrudView
    eyebrow="// FRONTEND_MODULE [ ECHOES ]"
    title="回声管理"
    desc="维护回声页展示的评论聚合内容"
    code="ECHOES"
    panel-title="回声列表"
    panel-en="ECHO_STREAM"
    create-label="添加回声"
    search-placeholder="搜索昵称、内容或文章…"
    :columns="columns"
    :fields="fields"
    :search-keys="['nickname', 'content', 'articleTitle']"
    :source="(echoList as unknown as Record<string, unknown>[])"
    :on-persist="persistRows"
  />
</template>
