<script setup lang="ts">
import type { Tag } from '@/types';

defineProps<{ tags: Tag[] }>();

const pad = (n: number) => String(n).padStart(2, '0');
</script>

<template>
  <section v-if="tags.length" class="tags hud-frame">
    <header class="tags__head">
      <span class="tags__square" aria-hidden="true" />
      <h3 class="tags__title">标签</h3>
      <span class="tags__en">// TAGS</span>
      <span class="tags__count">[ {{ pad(tags.length) }} ]</span>
    </header>

    <div class="tags__list">
      <RouterLink
        v-for="(tag, i) in tags"
        :key="tag.id"
        :to="`/tag/${tag.id}`"
        class="tag-chip"
      >
        <span class="tag-chip__no">{{ pad(i + 1) }}</span>
        <span class="tag-chip__name">{{ tag.name }}</span>
        <span class="tag-chip__arrow" aria-hidden="true">&#8599;</span>
      </RouterLink>
    </div>
  </section>
</template>

<style scoped lang="scss">
.tags {
  margin-top: 1.5rem;
  padding: 14px 16px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  font-family: var(--hud-font);

  &__head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
  }

  &__square {
    flex: none;
    width: 9px;
    height: 9px;
    background: var(--hud-red);
  }

  &__title {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.06em;
    line-height: 1;
    color: var(--hud-white);
  }

  &__en {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.14em;
    color: var(--hud-sub);
  }

  &__count {
    margin-left: auto;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.1em;
    color: var(--hud-red);
  }

  &__list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
}

.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 9px;
  border: 1px solid var(--hud-line-2);
  font-size: 12px;
  line-height: 1;
  color: var(--hud-text);
  background-color: var(--hud-panel);
  transition: border-color 0.2s, color 0.2s, background-color 0.2s;

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__name {
    white-space: nowrap;
  }

  &__arrow {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-sub);
    transition: color 0.2s, translate 0.25s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    color: var(--hud-white);
    background-color: rgb(230 57 70 / 6%);

    .tag-chip__arrow {
      color: var(--hud-red);
      translate: 2px -2px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .tag-chip__arrow {
    transition: none;
  }
}
</style>
