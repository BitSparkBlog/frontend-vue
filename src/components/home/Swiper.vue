<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { swiperList } from '@/data';
import EmptyState from '@/components/common/EmptyState.vue';
/**
 * HUD Banner：读取后台「轮播图管理」配置的电脑端 / 移动端图片、标题与跳转链接，
 * 按视口宽度选图作为整张 slide 的背景，文字信息压在左下角。无配置时显示空状态。
 */
/** 外链交给原生 <a>，站内路径才交给 RouterLink，避免被拼成 /https://xxx */
function isExternalUrl(url: string): boolean {
  return /^(https?:)?\/\//i.test(url) || /^(mailto:|tel:)/i.test(url);
}

/** 移动端（<=767px）优先用移动端图，未配置时回退电脑端图；反之亦然 */
const mobileQuery = '(max-width: 767px)';
const isMobile = ref(typeof window !== 'undefined' && window.matchMedia(mobileQuery).matches);
const syncMobile = (event: MediaQueryListEvent | MediaQueryList) => {
  isMobile.value = event.matches;
};
let mediaQuery: MediaQueryList | undefined;

const list = computed(() =>
  swiperList.map((item, index) => {
    const url = (item.url || '/').trim();
    const external = isExternalUrl(url);
    const image = isMobile.value
      ? item.imageMobile || item.image
      : item.image || item.imageMobile;
    return {
      id: item.id,
      title: item.title || '',
      image: image || '',
      external,
      linkProps: external
        ? { href: url, target: '_blank', rel: 'noopener noreferrer' }
        : { to: url },
      no: String(index + 1).padStart(2, '0'),
    };
  })
);

const current = ref(0);
let timer: ReturnType<typeof setInterval> | null = null;
const paused = ref(false);
let touchStartX = 0;

function next() {
  if (!list.value.length) return;
  current.value = (current.value + 1) % list.value.length;
}
function prev() {
  if (!list.value.length) return;
  current.value = (current.value - 1 + list.value.length) % list.value.length;
}
function onTouchStart(event: TouchEvent) {
  touchStartX = event.changedTouches[0]?.clientX ?? 0;
  paused.value = true;
}
function onTouchEnd(event: TouchEvent) {
  const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStartX;
  if (Math.abs(delta) > 40) {
    delta < 0 ? next() : prev();
  }
  paused.value = false;
}

function startAuto() {
  stopAuto();
  timer = setInterval(() => {
    if (!paused.value) next();
  }, 4000);
}
function stopAuto() {
  if (timer) clearInterval(timer);
  timer = null;
}

onMounted(() => {
  startAuto();
  mediaQuery = window.matchMedia(mobileQuery);
  syncMobile(mediaQuery);
  mediaQuery.addEventListener('change', syncMobile);
});
onBeforeUnmount(() => {
  stopAuto();
  mediaQuery?.removeEventListener('change', syncMobile);
});

/* 配置条数变化时把索引夹回有效范围，避免空白滑道 */
const activeIndex = computed(() => (list.value.length ? current.value % list.value.length : 0));
const trackStyle = computed(() => ({
  transform: `translateX(-${activeIndex.value * 100}%)`,
}));
const indexLabel = computed(() => String(activeIndex.value + 1).padStart(2, '0'));
</script>

<template>
  <EmptyState v-if="!list.length" text="暂无轮播图" style="min-height: 230px" />
  <div
    v-else
    class="swiper"
    @mouseenter="paused = true"
    @mouseleave="paused = false"
    @touchstart.passive="onTouchStart"
    @touchend.passive="onTouchEnd"
  >
    <div class="swiper__track" :style="trackStyle">
      <component
        v-for="item in list"
        :is="item.external ? 'a' : RouterLink"
        :key="item.id"
        v-bind="item.linkProps"
        class="swiper__slide"
        :style="item.image ? { backgroundImage: `url(${item.image})` } : undefined"
      >
        <div class="swiper__info">
          <p class="swiper__featured">FEATURED · {{ item.no }} / {{ list.length }}</p>
          <h3 class="swiper__title">{{ item.title }}</h3>
          <span class="swiper__meta">[ VIEW_SLIDE ] <AppIcon name="arrow-up-right" size="11px" /></span>
        </div>
      </component>
    </div>

    <!-- 桌面右下角竖排按钮 + 索引；移动端右下角横排按钮、不展示索引 -->
    <div class="swiper__nav">
      <button class="swiper__arrow" aria-label="上一张" @click.prevent="prev">
        <AppIcon name="angle-left" />
      </button>
      <button class="swiper__arrow" aria-label="下一张" @click.prevent="next">
        <AppIcon name="angle-right" />
      </button>
      <span class="swiper__index">BANNER / {{ indexLabel }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.swiper {
  position: relative;
  height: 160px;
  overflow: hidden;
  border: 1px solid var(--hud-line);
  border-radius: 0;
  background-color: var(--hud-panel);
  /* 14px 细网格，与分类卡/侧边栏同一 token */
  background-image:
    linear-gradient(to right, var(--hud-grid) 1px, transparent 1px),
    linear-gradient(to bottom, var(--hud-grid) 1px, transparent 1px);
  background-size: 16px 16px;
  font-family: var(--hud-font);

  @media (min-width: 640px) {
    height: 270px;
  }

  @media (min-width: 1024px) {
    height: 300px;
  }

  &__track {
    display: flex;
    height: 100%;
    transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &__slide {
    position: relative;
    flex: 0 0 100%;
    height: 100%;
    background-color: var(--hud-media-fallback);
    background-position: center;
    background-repeat: no-repeat;
    background-size: cover;

    /* 图片上压一层实色暗罩，保证 HUD 文字可读；不用渐变。
       暗罩深度按主题微调（浅色模式图片偏亮需更深），前景走 on-media token。 */
    &::after {
      content: '';
      position: absolute;
      inset: 0;
      background: var(--hud-media-scrim);
    }
  }

  &__info {
    position: absolute;
    z-index: 1;
    right: 2rem;
    bottom: 1.75rem;
    left: 2rem;
    max-width: 78%;
  }

  &__featured {
    margin-bottom: 10px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.12em;
    color: var(--hud-on-media-red);
  }

  &__title {
    overflow: hidden;
    font-size: 22px;
    font-weight: 700;
    line-height: 1.3;
    color: var(--hud-on-media);
    text-overflow: ellipsis;
    white-space: nowrap;

    @media (min-width: 1024px) {
      font-size: 26px;
    }
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 14px;
    font-size: 11px;
    color: var(--hud-on-media-sub);
  }

  &__stat {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  &__nav {
    position: absolute;
    z-index: 2;
    right: 20px;
    bottom: 1.75rem;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
  }

  &__arrow {
    display: flex;
    width: 34px;
    height: 30px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-line);
    border-radius: 0;
    background-color: var(--hud-panel);
    color: var(--hud-text);
    font-size: 14px;
    transition: border-color 0.2s ease, color 0.2s ease;

    &:hover {
      border-color: var(--hud-red);
      color: var(--hud-red);
    }
  }

  &__index {
    margin-top: 4px;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.08em;
    color: var(--hud-on-media-red);
    white-space: nowrap;
  }
}

@media (max-width: 767px) {
  .swiper {
    /* 文字整体上移，给右下角的翻页按钮让出位置 */
    &__info {
      right: 1rem;
      bottom: 3.5rem;
      left: 1rem;
      max-width: calc(100% - 2rem);
    }

    &__title {
      font-size: 18px;
    }

    /* 移动端翻页固定在右下角，横排两个方形按钮 */
    &__nav {
      top: auto;
      right: 12px;
      bottom: 12px;
      flex-direction: row;
      align-items: center;
      gap: 6px;
    }

    &__arrow {
      width: 30px;
      height: 28px;
    }

    /* 移动端不展示 BANNER / NN 读数，编号已在 FEATURED 行 */
    &__index {
      display: none;
    }
  }
}
</style>
