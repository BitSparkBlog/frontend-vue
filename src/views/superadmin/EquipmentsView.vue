<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { equipmentList } from '@/data/data';

const columns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'name', label: '装备', width: '220px' },
  { key: 'category', label: '分类', width: '90px' },
  { key: 'price', label: '价格', width: '100px', kind: 'num' as const },
  { key: 'buyTime', label: '购入日期', width: '110px', kind: 'mono' as const },
  { key: 'description', label: '描述', kind: 'truncate' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const fields = [
  { key: 'name', label: 'NAME / 装备名称', placeholder: '装备名称' },
  { key: 'category', label: 'CATEGORY / 分类', placeholder: '如 外设、音频' },
  { key: 'price', label: 'PRICE / 价格', kind: 'number' as const },
  { key: 'buyTime', label: 'BUY_TIME / 购入日期', placeholder: 'YYYY-MM-DD' },
  { key: 'description', label: 'DESC / 描述', kind: 'textarea' as const, placeholder: '一句话说明…' },
];

useSection('admin/equipments');
</script>

<template>
  <AdminCrudView
    eyebrow="// FRONTEND_MODULE [ EQUIPMENT ]"
    title="装备管理"
    desc="维护装备清单的名称、分类与价格信息"
    code="EQUIPMENT"
    panel-title="装备列表"
    panel-en="EQUIPMENT_LIST"
    create-label="添加装备"
    search-placeholder="搜索名称、分类或描述…"
    :columns="columns"
    :fields="fields"
    :search-keys="['name', 'category', 'description']"
    :source="(equipmentList as unknown as Record<string, unknown>[])"
  />
</template>
