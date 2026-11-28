<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string;
    subtitle?: string;
    icon?: string;
    /** 背景图（低透明度叠在网格底之上） */
    image?: string;
    height?: string;
  }>(),
  {
    height: '260px',
  }
);
</script>

<template>
  <header class="page-hero" :style="{ minHeight: height }">
    <div v-if="image" class="page-hero__bg" :style="{ backgroundImage: `url(${image})` }" />
    <div class="page-hero__grid" />
    <div class="page-hero__ruler" aria-hidden="true" />

    <div class="page-hero__inner">
      <div class="page-hero__eyebrow" aria-hidden="true">// PAGE_HEADER</div>
      <div v-if="$slots.icon || icon" class="page-hero__icon">
        <slot name="icon">
          <span v-if="icon" v-html="icon" />
        </slot>
      </div>
      <h1 class="page-hero__title">
        <span class="page-hero__bracket" aria-hidden="true">[</span>
        <span>{{ title }}</span>
        <span class="page-hero__bracket" aria-hidden="true">]</span>
      </h1>
      <p v-if="subtitle" class="page-hero__subtitle">{{ subtitle }}</p>
      <div v-if="$slots.extra" class="page-hero__extra">
        <slot name="extra" />
      </div>
    </div>
  </header>
</template>

<style scoped lang="scss">
.page-hero {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: clamp(4.75rem, 9vw, 6.5rem) 1rem clamp(2.25rem, 4vw, 3rem);
  border-bottom: 1px solid var(--hud-line);
  background: var(--hud-panel);
  border-radius: 0;

  &__bg {
    position: absolute;
    inset: 0;
    background-size: cover;
    background-position: center;
    opacity: 0.12;
  }

  /* HUD 网格底：与 hud-frame 同源，颜色跟随主题 */
  &__grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, var(--hud-grid) 1px, transparent 1px),
      linear-gradient(to bottom, var(--hud-grid) 1px, transparent 1px);
    background-size: 14px 14px;
  }

  /* 顶部红色刻度标尺 */
  &__ruler {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: 3px;
    background: repeating-linear-gradient(
      to right,
      var(--hud-red) 0 12px,
      transparent 12px 18px
    );
  }

  &__inner {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  &__eyebrow {
    margin-bottom: 14px;
    color: var(--hud-sub);
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
    font-size: 10px;
    line-height: 14px;
    letter-spacing: 0.14em;
  }

  &__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    margin-bottom: 12px;
    border: 1px solid var(--hud-red);
    color: var(--hud-red);
    font-size: 18px;

    :deep(svg) {
      width: 20px;
      height: 20px;
    }
  }

  &__title {
    display: inline-flex;
    align-items: baseline;
    gap: 0.2em;
    color: var(--hud-white);
    font-family: var(--hud-font);
    font-size: clamp(1.95rem, 1.35rem + 2.1vw, 3rem);
    font-weight: 700;
    line-height: 1.22;
    letter-spacing: 0.01em;
  }

  &__bracket {
    color: var(--hud-red);
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  }

  &__subtitle {
    max-width: 34rem;
    margin-top: 0.9rem;
    color: var(--hud-sub);
    font-size: 0.95rem;
    line-height: 1.75;
  }

  &__extra {
    margin-top: 1rem;
  }
}
</style>
