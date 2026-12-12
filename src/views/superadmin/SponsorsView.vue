<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import AdminCrudView from '@/components/admin/AdminCrudView.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { loadSection } from '@/stores/siteState';
import { syncResourceRequest } from '@/api/site';
import { sponsorTiers, sponsorRecords, brandPartners } from '@/data/data';

const tierColumns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'name', label: '档位', width: '140px' },
  { key: 'price', label: '金额', width: '100px' },
  { key: 'desc', label: '说明', width: '160px', kind: 'truncate' as const },
  { key: 'rights', label: '权益', kind: 'truncate' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const tierFields = [
  { key: 'name', label: 'NAME / 档位名称', placeholder: '如 一杯奶茶' },
  { key: 'price', label: 'PRICE / 金额文案', placeholder: '9.9' },
  { key: 'amount', label: 'AMOUNT / 支付金额（元）', kind: 'number' as const },
  { key: 'icon', label: 'ICON / 档位图标', kind: 'icon' as const },
  { key: 'desc', label: 'DESC / 说明', placeholder: '一句话说明' },
];

const recordColumns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'name', label: '赞助人', width: '140px' },
  { key: 'tier', label: '档位', width: '140px' },
  { key: 'amount', label: '金额', width: '90px', kind: 'num' as const },
  { key: 'time', label: '日期', width: '110px', kind: 'mono' as const },
  { key: 'message', label: '留言', kind: 'truncate' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const recordFields = [
  { key: 'name', label: 'NAME / 赞助人', placeholder: '昵称' },
  { key: 'tier', label: 'TIER / 档位', placeholder: '档位名称' },
  { key: 'amount', label: 'AMOUNT / 金额', kind: 'number' as const },
  { key: 'time', label: 'DATE / 日期', placeholder: 'YYYY-MM-DD' },
  { key: 'message', label: 'MESSAGE / 留言', placeholder: '赞助留言' },
];

const brandColumns = [
  { key: 'no', label: 'NO', width: '52px' },
  { key: 'name', label: '品牌', width: '200px' },
  { key: 'logo', label: 'LOGO', kind: 'mono' as const },
  { key: 'url', label: '链接', width: '160px', kind: 'mono' as const },
  { key: 'actions', label: '操作', width: '110px', kind: 'actions' as const },
];
const brandFields = [
  { key: 'name', label: 'NAME / 品牌名', placeholder: '品牌名称' },
  { key: 'logo', label: 'LOGO / 品牌图标', kind: 'upload' as const, uploadType: 'logo' },
  { key: 'url', label: 'LINK / 链接', placeholder: 'https://' },
];

const { show } = useAdminToast();

async function persist(resource: string, rows: Record<string, unknown>[]) {
  await syncResourceRequest(resource, rows);
  await Promise.all([
    loadSection('site', 'sponsorTiers'),
    loadSection('site', 'sponsorRecords'),
    loadSection('site', 'brandPartners'),
    loadSection('admin', 'sponsors'),
  ]);
  show('已保存到数据库');
}

useSection('admin/sponsors');
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// FRONTEND_MODULE [ SPONSORS ]</p>
        <h1 class="admin-page__title">赞助管理</h1>
        <p class="admin-page__desc">维护赞助档位、赞助记录与品牌合作伙伴</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ sponsorTiers.length }} ] TIERS</span>
        <span>[ {{ sponsorRecords.length }} ] RECORDS</span>
      </div>
    </header>

    <div class="sponsor-stack">
      <AdminCrudView
        bare
        panel-title="赞助档位"
        panel-en="SPONSOR_TIERS"
        create-label="添加档位"
        search-placeholder="搜索档位…"
        :columns="tierColumns"
        :fields="tierFields"
        :search-keys="['name', 'desc']"
        :source="(sponsorTiers as unknown as Record<string, unknown>[])"
        :on-persist="(rows) => persist('sponsor_tier', rows)"
      />
      <AdminCrudView
        bare
        panel-title="赞助记录"
        panel-en="SPONSOR_RECORDS"
        create-label="添加记录"
        search-placeholder="搜索赞助人、档位…"
        :columns="recordColumns"
        :fields="recordFields"
        :search-keys="['name', 'tier', 'message']"
        :source="(sponsorRecords as unknown as Record<string, unknown>[])"
        :on-persist="(rows) => persist('sponsor_record', rows)"
      />
      <AdminCrudView
        bare
        panel-title="品牌合作伙伴"
        panel-en="BRAND_PARTNERS"
        create-label="添加品牌"
        search-placeholder="搜索品牌…"
        :columns="brandColumns"
        :fields="brandFields"
        :search-keys="['name', 'url']"
        :source="(brandPartners as unknown as Record<string, unknown>[])"
        :on-persist="(rows) => persist('brand_partner', rows)"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

.sponsor-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
</style>
