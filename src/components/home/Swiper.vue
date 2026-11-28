<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { articleList } from '@/mock';
import { dayFormat } from '@/utils/dayFormat';
import FaIcon from '../common/FaIcon.vue';

/**
 * HUD Banner（参考图）：网格底 + 左红竖条 + 左下文字信息 + 右下翻页。
 * 复用文章数据，分类/摘要/日期/浏览量都从 articleList 取。
 */
const list = computed(() =>
  articleList.slice(0, 5).map((item) => ({
    id: item.id,
    title: item.title,
    abstract: item.abstract ?? '',
    category: item.cateList?.[0]?.name ?? '未分类',
    date: dayFormat(item.createTime),
    readCount: item.readCount ?? 0,
    url: `/article/${item.id}`,
  }))
);

const current = ref(0);
let timer: ReturnType<typeof setInterval> | null = null;
const paused = ref(false);

function next() {
  current.value = (current.value + 1) % list.value.length;
}
function prev() {
  current.value = (current.value - 1 + list.value.length) % list.value.length;
}
function go(i: number) {
  current.value = i;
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

onMounted(startAuto);
onBeforeUnmount(stopAuto);

const trackStyle = computed(() => ({
  transform: `translateX(-${current.value * 100}%)`,
}));
const indexLabel = computed(() => String(current.value + 1).padStart(2, '0'));
</script>

<template>
  <div
    class="swiper"
    @mouseenter="paused = true"
    @mouseleave="paused = false"
  >
    <div class="swiper__track" :style="trackStyle">
      <RouterLink
        v-for="item in list"
        :key="item.id"
        :to="item.url"
        class="swiper__slide"
      >
        <div class="swiper__info">
          <p class="swiper__featured">FEATURED · {{ item.category }}</p>
          <h3 class="swiper__title">{{ item.title }}</h3>
          <p class="swiper__desc">{{ item.abstract }}</p>
          <div class="swiper__meta">
            <span class="swiper__stat">
              <FaIcon name="clock" size="11px" />
              {{ item.date }}
            </span>
            <span class="swiper__stat">
              <FaIcon name="eye" size="11px" />
              {{ item.readCount }}
            </span>
          </div>
        </div>
      </RouterLink>
    </div>

    <!-- 右下翻页：上下两个方形按钮 + 索引 -->
    <div class="swiper__nav">
      <button class="swiper__arrow" aria-label="上一张" @click.prevent="prev">
        <FaIcon name="angle-left" />
      </button>
      <button class="swiper__arrow" aria-label="下一张" @click.prevent="next">
        <FaIcon name="angle-right" />
      </button>
      <span class="swiper__index">BANNER / {{ indexLabel }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.swiper {
  position: relative;
  height: 230px;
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
  }

  &__info {
    position: absolute;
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
    color: var(--hud-red);
  }

  &__title {
    overflow: hidden;
    font-size: 22px;
    font-weight: 700;
    line-height: 1.3;
    color: var(--hud-white);
    text-overflow: ellipsis;
    white-space: nowrap;

    @media (min-width: 1024px) {
      font-size: 26px;
    }
  }

  &__desc {
    overflow: hidden;
    margin-top: 8px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--hud-sub);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 14px;
    font-size: 11px;
    color: var(--hud-sub);
  }

  &__stat {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  &__nav {
    position: absolute;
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
    color: var(--hud-red);
    white-space: nowrap;
  }
}

@media (max-width: 640px) {
  .swiper {
    &__info {
      right: 1rem;
      left: 1rem;
      max-width: calc(100% - 2rem);
    }

    &__title {
      font-size: 18px;
    }
  }
}
</style>
