<script setup lang="ts">
import type { Article } from '@/types';
import RiIcon from '../common/RiIcon.vue';

defineProps<{
  prev?: Article;
  next?: Article;
}>();
</script>

<template>
  <nav class="updown" aria-label="文章翻页">
    <!-- 上一篇 -->
    <component
      :is="prev ? 'RouterLink' : 'div'"
      :to="prev ? `/article/${prev.id}` : undefined"
      class="updown__card hud-frame"
      :class="{ 'updown__card--disabled': !prev }"
    >
      <span class="updown__label">
        <span class="updown__square" aria-hidden="true" />
        <span>上一篇</span>
        <span class="updown__en">// PREV_ARTICLE</span>
      </span>
      <p class="updown__title">
        <span class="updown__arrow updown__arrow--left" aria-hidden="true">
          <RiIcon name="arrow-left-s" :size="14" />
        </span>
        <span class="updown__title-text">{{ prev ? prev.title : '已经是第一篇了' }}</span>
      </p>
    </component>

    <!-- 下一篇 -->
    <component
      :is="next ? 'RouterLink' : 'div'"
      :to="next ? `/article/${next.id}` : undefined"
      class="updown__card updown__card--right hud-frame"
      :class="{ 'updown__card--disabled': !next }"
    >
      <span class="updown__label updown__label--right">
        <span class="updown__square" aria-hidden="true" />
        <span>下一篇</span>
        <span class="updown__en">// NEXT_ARTICLE</span>
      </span>
      <p class="updown__title updown__title--right">
        <span class="updown__title-text">{{ next ? next.title : '已经是最后一篇了' }}</span>
        <span class="updown__arrow updown__arrow--right" aria-hidden="true">
          <RiIcon name="arrow-right-s" :size="14" />
        </span>
      </p>
    </component>
  </nav>
</template>

<style scoped lang="scss">
.updown {
  width: 100%;
  margin: 3rem 0 2rem;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;

  @media (min-width: 640px) {
    gap: 1.5rem;
  }

  &__card {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 10px;
    min-width: 0;
    min-height: 104px;
    padding: 12px;
    border: 1px solid var(--hud-line-2);
    background-color: var(--hud-panel);
    font-family: var(--hud-font);
    transition: border-color 0.2s, background-color 0.2s;

    @media (min-width: 640px) {
      gap: 14px;
      min-height: 132px;
      padding: 1.5rem 1.75rem;
    }

    &:hover {
      border-color: var(--hud-red);
      background-color: var(--hud-panel-2);

      .updown__label {
        color: var(--hud-red);
      }

      .updown__arrow--left {
        translate: -3px 0;
      }

      .updown__arrow--right {
        translate: 3px 0;
      }
    }

    &--right {
      align-items: flex-end;
      text-align: right;
    }

    /* 不可用：虚线框 + 灰化读数，四角角标保留作框架装饰 */
    &--disabled {
      cursor: not-allowed;
      border-style: dashed;

      &:hover {
        border-color: var(--hud-line-2);
        background-color: var(--hud-panel);

        .updown__label {
          color: var(--hud-sub);
        }

        .updown__arrow {
          translate: 0 0;
        }
      }

      .updown__label,
      .updown__title,
      .updown__arrow {
        color: var(--hud-sub);
      }

      .updown__square {
        background: var(--hud-sub);
      }
    }
  }

  &__label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.14em;
    color: var(--hud-sub);
    transition: color 0.2s;

    &--right {
      flex-direction: row-reverse;
    }
  }

  &__square {
    flex: none;
    width: 9px;
    height: 9px;
    background: var(--hud-red);
  }

  &__en {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0.12em;
    color: var(--hud-sub);

    /* 窄屏两卡同行，隐藏英文标识避免挤压标题 */
    @media (max-width: 639px) {
      display: none;
    }
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.5;
    color: var(--hud-white);

    @media (min-width: 640px) {
      font-size: 1.0625rem;
    }

    &--right {
      justify-content: flex-end;
    }
  }

  &__title-text {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    min-width: 0;
  }

  /* 方括号箭头：hover 时水平轻移，指数缓出，不做弹性 */
  &__arrow {
    display: inline-flex;
    align-items: center;
    flex: none;
    color: var(--hud-red);
    transition: translate 0.25s cubic-bezier(0.22, 1, 0.36, 1);

    &::before,
    &::after {
      font-family: 'SFMono-Regular', Consolas, monospace;
      font-size: 12px;
      color: var(--hud-red);
    }

    &::before {
      content: '[';
    }

    &::after {
      content: ']';
    }
  }
}
</style>
