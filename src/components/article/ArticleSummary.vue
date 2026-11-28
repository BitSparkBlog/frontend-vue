<script setup lang="ts">
defineProps<{ abstract?: string }>();
</script>

<template>
  <aside v-if="abstract" class="summary hud-frame">
    <header class="summary__head">
      <span class="summary__square" aria-hidden="true" />
      <h2>文章摘要</h2>
      <span class="summary__en">ABSTRACT</span>
    </header>
    <p class="summary__text">{{ abstract }}</p>
  </aside>
</template>

<style scoped lang="scss">
.summary {
  padding: 1.25rem 1.5rem;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  font-family: var(--hud-font);

  &__head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 0.875rem;

    h2 {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.06em;
      line-height: 1;
      color: var(--hud-white);
    }
  }

  &__square {
    flex: none;
    width: 9px;
    height: 9px;
    background: var(--hud-red);
  }

  &__en {
    margin-left: auto;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.2em;
    color: var(--hud-sub);
  }

  &__text {
    position: relative;
    z-index: 1;
    margin: 0;
    font-size: 15px;
    line-height: 1.75;
    letter-spacing: 0.02em;
    color: var(--hud-text);
  }
}
</style>
