<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { swiperList } from '@/data';

const columns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'title', label: '标题', width: '240px' },
  { key: 'image', label: '图片地址', kind: 'mono' as const },
  { key: 'url', label: '跳转链接', width: '150px', kind: 'mono' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const fields = [
  { key: 'title', label: 'TITLE / 标题', placeholder: '轮播标题' },
  { key: 'image', label: 'IMAGE / 轮播图片', kind: 'upload' as const, uploadType: 'slide' },
  { key: 'url', label: 'LINK / 跳转链接', placeholder: '/article/1' },
];

useSection('admin/slides');
</script>

<template>
  <AdminCrudView
    eyebrow="// FRONTEND_MODULE [ HERO_SLIDER ]"
    title="轮播图管理"
    desc="维护首页 Hero 轮播的图片、标题与跳转"
    code="SLIDER"
    panel-title="轮播列表"
    panel-en="HERO_SLIDES"
    create-label="添加轮播"
    search-placeholder="搜索标题…"
    :columns="columns"
    :fields="fields"
    :search-keys="['title']"
    :source="(swiperList as unknown as Record<string, unknown>[])"
  />
</template>
