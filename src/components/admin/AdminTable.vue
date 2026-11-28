<script setup lang="ts">
export interface AdminColumn {
  key: string;
  label: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

defineProps<{
  columns: AdminColumn[];
  rows: Record<string, unknown>[];
  rowKey?: string;
  empty?: string;
}>();

const emit = defineEmits<{ (e: 'row-click', row: Record<string, unknown>): void }>();
</script>

<template>
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead>
        <tr>
          <th
            v-for="col in columns"
            :key="col.key"
            :style="{ width: col.width, textAlign: col.align ?? 'left' }"
          >
            {{ col.label }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, i) in rows" :key="String(row[rowKey ?? 'id'] ?? i)" @click="emit('row-click', row)">
          <td
            v-for="col in columns"
            :key="col.key"
            :style="{ textAlign: col.align ?? 'left' }"
          >
            <slot :name="`cell-${col.key}`" :row="row" :value="row[col.key]">
              {{ row[col.key] }}
            </slot>
          </td>
        </tr>
        <tr v-if="rows.length === 0">
          <td :colspan="columns.length" class="admin-table__empty">
            [ {{ empty ?? 'NO_DATA' }} ]
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped lang="scss">
.admin-table-wrap {
  width: 100%;
  overflow-x: auto;
}

.admin-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;

  thead tr {
    border-bottom: 1px solid var(--hud-line-2);
    background: var(--hud-panel-2);
  }

  th {
    padding: 10px 14px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.08em;
    white-space: nowrap;
    color: var(--hud-sub);
  }

  tbody tr {
    border-bottom: 1px solid var(--hud-line);
    transition: background-color 0.15s ease;

    &:last-child {
      border-bottom: none;
    }

    &:hover {
      background: var(--hud-panel-2);
    }
  }

  td {
    padding: 11px 14px;
    color: var(--hud-text);
    vertical-align: middle;
  }

  &__empty {
    padding: 40px 14px !important;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.1em;
    text-align: center !important;
    color: var(--hud-sub) !important;
  }
}
</style>
