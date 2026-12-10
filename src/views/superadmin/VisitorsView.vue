<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { useSyncedRows } from '@/composables/useSyncedRows';
import { computed, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminTable from '@/components/admin/AdminTable.vue';
import AdminPager from '@/components/admin/AdminPager.vue';
import { useConfigStore } from '@/stores/config';
import { adminVisitors, type AdminVisitor } from '@/data/admin';

const rows = useSyncedRows(adminVisitors);
const keyword = ref('');
const filter = ref<'all' | 'bound' | 'legacy' | 'located'>('all');
const page = ref(1);
const config = useConfigStore();
const pageSize = computed(() => Math.max(1, config.listPageSize || 8));

const total = computed(() => rows.value.length);
const boundCount = computed(() => rows.value.filter((r) => r.username !== '').length);
const locatedCount = computed(() => rows.value.filter((r) => r.longitude !== null && r.latitude !== null).length);

const filtered = computed(() =>
  rows.value.filter((r) => {
    const hit =
      !keyword.value ||
      `${r.username}${r.nickname}${r.ipHash}`.toLowerCase().includes(keyword.value.toLowerCase());
    if (filter.value === 'bound') return hit && r.username !== '';
    if (filter.value === 'legacy') return hit && r.username === '';
    if (filter.value === 'located') return hit && r.longitude !== null && r.latitude !== null;
    return hit;
  })
);
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));

useSection('admin/visitors');
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// ENGAGEMENT_MODULE [ VISITORS ]</p>
        <h1 class="admin-page__title">访客列表</h1>
        <p class="admin-page__desc">已登记的访客档案、来源与定位读数</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ total }} ] TOTAL</span>
        <span>[ {{ boundCount }} ] ACCOUNT</span>
        <span>[ {{ locatedCount }} ] LOCATED</span>
      </div>
    </header>

    <AdminPanel title="访客档案" en="VISITOR_DIRECTORY" :count="filtered.length">
      <div class="admin-toolbar">
        <div class="admin-toolbar__search">
          <AppIcon name="ri-search-line" :size="14" />
          <input v-model="keyword" class="admin-input" placeholder="搜索账号、昵称或 IP 前缀…" @input="page = 1" />
        </div>
        <select v-model="filter" class="admin-select admin-select--inline" @change="page = 1">
          <option value="all">全部档案</option>
          <option value="bound">已绑账号</option>
          <option value="legacy">历史档案</option>
          <option value="located">已定位</option>
        </select>
      </div>

      <AdminTable
        :rows="paged"
        :row-key="'id'"
        :columns="[
          { key: 'no', label: 'NO', width: '52px' },
          { key: 'avatar', label: '头像', width: '64px' },
          { key: 'username', label: '账号', width: '124px' },
          { key: 'nickname', label: '昵称', width: '120px' },
          { key: 'geo', label: '坐标', width: '150px' },
          { key: 'ipHash', label: 'IP', width: '100px' },
          { key: 'createTime', label: '登记时间', width: '150px' },
        ]"
      >
        <template #cell-no="{ row }">
          <span class="admin-num">{{ String(rows.indexOf(row as AdminVisitor) + 1).padStart(2, '0') }}</span>
        </template>
        <template #cell-avatar="{ row }">
          <img
            v-if="(row as AdminVisitor).avatar"
            class="visitor-avatar"
            :src="(row as AdminVisitor).avatar"
            alt=""
          />
          <span v-else class="visitor-avatar visitor-avatar--empty">NO_IMG</span>
        </template>
        <template #cell-username="{ row }">
          <span v-if="(row as AdminVisitor).username" class="visitor-account">{{ (row as AdminVisitor).username }}</span>
          <span v-else class="admin-badge admin-badge--warn">历史档案</span>
        </template>
        <template #cell-nickname="{ row }">
          <span class="admin-truncate" style="font-weight: 600">{{ (row as AdminVisitor).nickname || '—' }}</span>
        </template>
        <template #cell-geo="{ row }">
          <span class="admin-mono">{{ (row as AdminVisitor).longitude !== null && (row as AdminVisitor).latitude !== null ? `${(row as AdminVisitor).longitude}, ${(row as AdminVisitor).latitude}` : '—' }}</span>
        </template>
        <template #cell-ipHash="{ row }">
          <span class="admin-mono">{{ (row as AdminVisitor).ipHash }}…</span>
        </template>
        <template #cell-createTime="{ row }">
          <span class="admin-mono">{{ (row as AdminVisitor).createTime }}</span>
        </template>
      </AdminTable>

      <AdminPager v-model="page" :total="filtered.length" :page-size="pageSize" />
    </AdminPanel>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

.admin-select--inline {
  width: auto;
  min-width: 110px;
}

.visitor-avatar {
  display: block;
  width: 40px;
  height: 40px;
  border: 1px solid var(--hud-line-2);
  object-fit: cover;

  &--empty {
    display: flex;
    align-items: center;
    justify-content: center;
    border-style: dashed;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
  }
}

.visitor-account {
  font-family: 'SFMono-Regular', Consolas, monospace;
  color: var(--hud-red);
}
</style>
