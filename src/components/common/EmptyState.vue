<script setup lang="ts">
/**
 * EmptyState —— HUD 终端风空状态
 *
 * 纯 CSS 图形，不依赖 empty.svg：1px 虚线框 + 网格底 + 四角角标 + 终端读数。
 * compact 用于侧栏窄面板，默认尺寸用于正文区块。
 */
withDefaults(
  defineProps<{
    text?: string;
    hint?: string;
    compact?: boolean;
  }>(),
  {
    text: '暂无数据',
    hint: '',
    compact: false,
  }
);
</script>

<template>
  <div class="empty-state" :class="{ 'empty-state--compact': compact }" role="status">
    <i class="empty-state__corner empty-state__corner--tl" aria-hidden="true" />
    <i class="empty-state__corner empty-state__corner--tr" aria-hidden="true" />
    <i class="empty-state__corner empty-state__corner--bl" aria-hidden="true" />
    <i class="empty-state__corner empty-state__corner--br" aria-hidden="true" />

    <div class="empty-state__mark" aria-hidden="true">
      <span class="empty-state__slash">//</span>
      <span class="empty-state__code">NO DATA</span>
    </div>
    <p class="empty-state__text">{{ text }}</p>
    <p v-if="hint" class="empty-state__hint">{{ hint }}</p>
  </div>
</template>

<style scoped lang="scss">
.empty-state {
  position: relative;
  display: flex;
  margin-top: 16px;
  min-height: 180px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 22px 16px;
  border: 1px dashed var(--hud-line);
  border-radius: 0;
  background:
    repeating-linear-gradient(0deg, transparent 0 19px, var(--hud-grid) 19px 20px),
    repeating-linear-gradient(90deg, transparent 0 19px, var(--hud-grid) 19px 20px);
  text-align: center;

  &--compact {
    min-height: 108px;
    gap: 5px;
    padding: 14px 12px;
  }

  &__corner {
    position: absolute;
    width: 6px;
    height: 6px;
    border: 1px solid var(--hud-red);

    &--tl {
      top: -1px;
      left: -1px;
      border-right: 0;
      border-bottom: 0;
    }

    &--tr {
      top: -1px;
      right: -1px;
      border-left: 0;
      border-bottom: 0;
    }

    &--bl {
      bottom: -1px;
      left: -1px;
      border-right: 0;
      border-top: 0;
    }

    &--br {
      right: -1px;
      bottom: -1px;
      border-left: 0;
      border-top: 0;
    }
  }

  &__mark {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.16em;
    line-height: 14px;
  }

  &__slash {
    color: var(--hud-sub);
  }

  &__code {
    color: var(--hud-red);
  }

  &__text {
    font-size: 13px;
    line-height: 18px;
    color: var(--hud-text);
  }

  &__hint {
    font-size: 11px;
    line-height: 16px;
    color: var(--hud-sub);
  }

  &--compact &__text {
    font-size: 12px;
    line-height: 16px;
  }

  &--compact &__hint {
    font-size: 10px;
    line-height: 14px;
  }
}
</style>
