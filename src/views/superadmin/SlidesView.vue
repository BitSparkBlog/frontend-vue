<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { loadSection } from '@/stores/siteState';
import { saveSlidesRequest } from '@/api/site';
import { swiperList } from '@/data';

const columns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'title', label: '标题', width: '200px' },
  { key: 'image', label: '电脑端图片', kind: 'mono' as const },
  { key: 'imageMobile', label: '移动端图片', kind: 'mono' as const },
  { key: 'url', label: '跳转链接', width: '140px', kind: 'mono' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const fields = [
  { key: 'title', label: 'TITLE / 标题', placeholder: '轮播标题' },
  { key: 'image', label: 'IMAGE_PC / 电脑端图片', kind: 'upload' as const, uploadType: 'slide' },
  { key: 'imageMobile', label: 'IMAGE_MOBILE / 移动端图片', kind: 'upload' as const, uploadType: 'slide-mobile' },
  { key: 'url', label: 'LINK / 跳转链接', placeholder: '/article/1' },
];

const { show } = useAdminToast();

/** 整表覆盖保存：保存后刷新后台表格与首页轮播数据源 */
async function persistSlides(rows: Record<string, unknown>[]) {
  await saveSlidesRequest(rows);
  await Promise.all([loadSection('admin', 'slides'), loadSection('site', 'swiper')]);
  show('已保存到数据库');
}

useSection('admin/slides');
</script>

<template>
  <AdminCrudView
    eyebrow="// FRONTEND_MODULE [ HERO_SLIDER ]"
    title="轮播图管理"
    desc="维护首页轮播的电脑端 / 移动端图片、标题与跳转"
    code="SLIDER"
    panel-title="轮播列表"
    panel-en="HERO_SLIDES"
    create-label="添加轮播"
    search-placeholder="搜索标题…"
    :columns="columns"
    :fields="fields"
    :search-keys="['title']"
    :source="(swiperList as unknown as Record<string, unknown>[])"
    :on-persist="persistSlides"
  />
</template>
