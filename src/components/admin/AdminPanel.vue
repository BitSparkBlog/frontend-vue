<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string;
    en?: string;
    code?: string;
    count?: string | number;
    frame?: boolean;
  }>(),
  { frame: true }
);
</script>

<template>
  <section class="admin-panel" :class="{ 'hud-frame': frame }">
    <header class="admin-panel__head">
      <span class="admin-panel__mark" />
      <h2 class="admin-panel__title">{{ title }}</h2>
      <span v-if="en" class="admin-panel__en">// {{ en }}</span>
      <span v-if="code" class="admin-panel__code">{{ code }}</span>
      <span v-if="count !== undefined" class="admin-panel__count">[ {{ count }} ]</span>
      <div v-if="$slots.actions" class="admin-panel__actions"><slot name="actions" /></div>
    </header>
    <div class="admin-panel__body"><slot /></div>
  </section>
</template>

<style scoped lang="scss">
.admin-panel {
  border: 1px solid var(--hud-line-2);
  background-color: var(--hud-panel);

  &__head {
    display: flex;
    min-height: 44px;
    align-items: center;
    gap: 10px;
    padding: 0 14px;
    border-bottom: 1px solid var(--hud-line);
  }

  &__mark {
    flex: none;
    width: 8px;
    height: 8px;
    background: var(--hud-red);
  }

  &__title {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    color: var(--hud-white);
  }

  &__en,
  &__code,
  &__count {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.06em;
    white-space: nowrap;
  }

  &__en {
    color: var(--hud-sub);
  }

  &__code {
    padding: 1px 5px;
    border: 1px solid var(--hud-line-2);
    color: var(--hud-sub);
  }

  &__count {
    margin-left: auto;
    color: var(--hud-red);
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__body {
    position: relative;
    z-index: 1;
    padding: 10px;
  }
}

@media (max-width: 640px) {
  .admin-panel {
    &__en {
      display: none;
    }
  }
}
</style>
