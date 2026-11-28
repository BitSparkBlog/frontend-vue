<script setup lang="ts">
import Starry from './Starry.vue';
import Typed from './Typed.vue';
import HeroTicker from './HeroTicker.vue';

withDefaults(
  defineProps<{
    image?: string;
    title?: string;
    subtitle?: string;
    /** 副标题打字词条（传入则副标题变为打字机） */
    subtitleWords?: string[];
    /** 首页 Hero 模式：副标题升级为主视觉大标题 */
    hero?: boolean;
    /** 全屏图（16:9） */
    fullImage?: boolean;
    /** 是否展示星空 */
    starry?: boolean;
    /** 底部滚动信息条 */
    isRipple?: boolean;
    /** 标题打字词条 */
    words?: string[];
    height?: string;
  }>(),
  {
    fullImage: false,
    starry: true,
    isRipple: true,
    hero: false,
    height: '',
  }
);
</script>

<template>
  <section
    class="slide"
    :class="{ 'slide--full': fullImage, 'slide--ticker': isRipple }"
    :style="height ? { height } : undefined"
  >
    <!-- 背景图 -->
    <div class="slide__bg" :style="{ backgroundImage: `url(${image})` }" />

    <!-- 暗色遮罩 -->
    <div class="slide__overlay" />

    <!-- 星空粒子 -->
    <div v-if="starry" class="slide__starry">
      <Starry />
    </div>

    <!-- 内容 -->
    <div class="slide__content">
      <slot>
        <h1 v-if="title || words?.length" class="slide__title custom_text_shadow">
          <Typed v-if="words?.length" :strings="words" />
          <span v-else>{{ title }}</span>
        </h1>

        <p
          v-if="subtitle || subtitleWords?.length"
          class="slide__subtitle"
          :class="hero ? 'slide__subtitle--hero custom_text_shadow' : ''"
        >
          <Typed v-if="subtitleWords?.length" :strings="subtitleWords" />
          <template v-else>{{ subtitle }}</template>
        </p>
      </slot>
    </div>

    <!-- 底部与页面背景衔接的渐变 -->
    <div class="slide__fade" />
  </section>

  <!-- 底部滚动信息条（替代原 CSS 波浪） -->
  <HeroTicker v-if="isRipple" />
</template>

<style scoped lang="scss">
.slide {
  position: relative;
  isolation: isolate;
  width: 100%;
  height: 300px;
  overflow: hidden;
  background-color: #232931;

  @media (min-width: 640px) {
    height: 500px;
  }

  @media (min-width: 768px) {
    height: 650px;
  }

  &--full {
    height: auto;
    aspect-ratio: 16 / 9;
  }

  &__bg {
    position: absolute;
    inset: 0;
    z-index: 0;
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    transform: scale(1.02);
  }

  &__overlay {
    position: absolute;
    inset: 0;
    z-index: 1;
    background-color: rgba(0, 0, 0, 0.2);
  }

  &__starry {
    position: absolute;
    inset: 0;
    z-index: 2;
  }

  &__content {
    position: absolute;
    inset: 0;
    z-index: 3;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    padding: 0 1.5rem;
    text-align: center;
    color: #fff;
    pointer-events: none;
  }

  &__title {
    font-size: 1.9rem;
    font-weight: 700;
    letter-spacing: 2px;

    @media (min-width: 768px) {
      font-size: 3rem;
    }
  }

  &__subtitle {
    max-width: 640px;
    font-size: 0.95rem;
    color: rgba(255, 255, 255, 0.85);

    @media (min-width: 768px) {
      font-size: 1.1rem;
    }
  }

  /* 首页 Hero：与源站 Typed 位置/字号一致（top 45% → 40%，20px → 30px） */
  &__subtitle--hero {
    position: absolute;
    top: 45%;
    left: 50%;
    width: 80%;
    max-width: none;
    margin: 0;
    transform: translateX(-50%);
    color: var(--hud-typed-color);
    text-shadow: var(--hud-hero-shadow);
    font-size: 16px;
    line-height: 28px;

    @media (min-width: 400px) {
      font-size: 20px;
    }

    @media (min-width: 640px) {
      top: 40%;
      font-size: 30px;
      line-height: 40px;
    }

    @media (min-width: 768px) {
      line-height: 50px;
    }
  }

  /* 底部 20% 渐隐：默认接页面背景；带信息条时接条带深色，避免断层 */
  &__fade {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 4;
    height: 20%;
    pointer-events: none;
    background-image: linear-gradient(to top, var(--hud-bg), transparent);
  }

  &--ticker &__fade {
    background-image: linear-gradient(to top, var(--hud-ticker-bg), transparent);
  }
}
</style>
