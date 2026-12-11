<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { loadSection } from '@/stores/siteState';
import { syncResourceRequest } from '@/api/site';
import { footprintList } from '@/data/data';

const columns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'title', label: '标题', width: '180px' },
  { key: 'address', label: '地点', width: '130px' },
  { key: 'longitude', label: '经度', width: '100px', kind: 'num' as const },
  { key: 'latitude', label: '纬度', width: '100px', kind: 'num' as const },
  { key: 'createTime', label: '日期', width: '110px', kind: 'mono' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const fields = [
  { key: 'title', label: 'TITLE / 标题', placeholder: '足迹标题' },
  { key: 'address', label: 'ADDRESS / 地点', placeholder: '如 云南 大理' },
  {
    key: 'longitude',
    label: 'LOCATION / 坐标',
    kind: 'coordinate' as const,
    latKey: 'latitude',
    placeholder: '点击拾取足迹坐标，或手动输入 经度,纬度',
  },
  { key: 'createTime', label: 'DATE / 日期', placeholder: 'YYYY-MM-DD' },
  { key: 'description', label: 'DESC / 描述', kind: 'textarea' as const, placeholder: '旅途记录…' },
];


const { show } = useAdminToast();

/** 整表同步到数据库，保存后刷新后台数据源 */
async function persistRows(rows: Record<string, unknown>[]) {
  await syncResourceRequest('footprint', rows);
  await Promise.all([loadSection('site', 'footprint'), loadSection('admin', 'footprints')]);
  show('已保存到数据库');
}

useSection('admin/footprints');
</script>

<template>
  <AdminCrudView
    eyebrow="// FRONTEND_MODULE [ FOOTPRINT ]"
    title="足迹管理"
    desc="维护足迹地图的坐标点与旅行记录"
    code="FOOTPRINT"
    panel-title="足迹列表"
    panel-en="FOOTPRINT_MAP"
    create-label="添加足迹"
    search-placeholder="搜索标题或地点…"
    :columns="columns"
    :fields="fields"
    :search-keys="['title', 'address', 'description']"
    :source="(footprintList as unknown as Record<string, unknown>[])"
    :on-persist="persistRows"
  />
</template>
