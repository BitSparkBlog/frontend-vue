<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { loadSection } from '@/stores/siteState';
import { syncResourceRequest } from '@/api/site';
import { rssList } from '@/data/data';

const columns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'title', label: '标题', kind: 'truncate' as const },
  { key: 'source', label: '订阅源', width: '150px' },
  { key: 'createTime', label: '时间', width: '150px', kind: 'mono' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const fields = [
  { key: 'title', label: 'TITLE / 标题', placeholder: '文章标题' },
  { key: 'source', label: 'SOURCE / 订阅源', placeholder: '如 阮一峰的网络日志' },
  { key: 'author', label: 'AUTHOR / 作者', placeholder: '作者名' },
  { key: 'link', label: 'LINK / 原文链接', placeholder: 'https://' },
  { key: 'createTime', label: 'TIME / 时间', placeholder: 'YYYY-MM-DD HH:mm:ss' },
  { key: 'description', label: 'DESC / 摘要', kind: 'textarea' as const, placeholder: '文章摘要…' },
];


const { show } = useAdminToast();

/** 整表同步到数据库，保存后刷新后台数据源 */
async function persistRows(rows: Record<string, unknown>[]) {
  await syncResourceRequest('rss', rows);
  await Promise.all([loadSection('site', 'fishpond'), loadSection('admin', 'fishpond')]);
  show('已保存到数据库');
}

useSection('admin/fishpond');
</script>

<template>
  <AdminCrudView
    eyebrow="// FRONTEND_MODULE [ FISHPOND ]"
    title="鱼塘管理"
    desc="维护鱼塘页的 RSS 订阅聚合内容"
    code="FISHPOND"
    panel-title="订阅列表"
    panel-en="RSS_FEED"
    create-label="添加条目"
    search-placeholder="搜索标题、订阅源或作者…"
    :columns="columns"
    :fields="fields"
    :search-keys="['title', 'source', 'author']"
    :source="(rssList as unknown as Record<string, unknown>[])"
    :on-persist="persistRows"
  />
</template>
