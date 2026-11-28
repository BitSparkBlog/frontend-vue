<script setup lang="ts">
import { computed, ref } from 'vue';
import { footprintList } from '@/mock';
import { dayFormat } from '@/utils/dayFormat';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import MasonryGrid from '@/components/common/MasonryGrid.vue';
import FaIcon from '@/components/common/FaIcon.vue';

/* ---------------- 抽象星图（按经纬度归一化到画布，非地图） ---------------- */
const BOUNDS = { minLon: 73, maxLon: 135, minLat: 18, maxLat: 54 };
const nodes = computed(() =>
  footprintList.map((f) => ({
    id: f.id,
    title: f.title,
    address: f.address,
    x: ((f.longitude - BOUNDS.minLon) / (BOUNDS.maxLon - BOUNDS.minLon)) * 100,
    y: 100 - ((f.latitude - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100,
  }))
);

const hoverId = ref<number | null>(null);

/* ---------------- 详情 ---------------- */
const active = ref<typeof footprintList[number] | null>(null);
const previewSrc = ref('');
</script>

<template>
  <div>
    <PageHeroHeader title="足迹" subtitle="去过的地方，都是故事" />

    <div class="container-page">
      <div class="page-content page-content--wide">
        <!-- 抽象位置星图（示意，非地理地图） -->
        <section class="board">
          <p class="board__hint">
            <FaIcon name="circle-info" /> 位置分布示意图（抽象展示，非地理地图）
          </p>

          <svg class="board__svg" viewBox="0 0 100 60" preserveAspectRatio="none">
            <line
              v-for="(n, i) in nodes"
              :key="'l' + n.id"
              :x1="nodes[i].x / 1"
              :y1="nodes[i].y * 0.6"
              :x2="nodes[(i + 1) % nodes.length].x"
              :y2="nodes[(i + 1) % nodes.length].y * 0.6"
              stroke="url(#lineGrad)"
              stroke-width="0.18"
              stroke-dasharray="1 1"
              opacity="0.5"
            />
            <defs>
              <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" :style="{ stopColor: 'var(--hud-red)' }" />
                <stop offset="100%" stop-color="#c8a2ff" />
              </linearGradient>
            </defs>
          </svg>

          <button
            v-for="n in nodes"
            :key="n.id"
            class="board__node"
            :class="{ 'board__node--hover': hoverId === n.id }"
            :style="{ left: `${n.x}%`, top: `${n.y * 0.6 + 12}%` }"
            @mouseenter="hoverId = n.id"
            @mouseleave="hoverId = null"
            @click="active = footprintList.find((f) => f.id === n.id) ?? null"
          >
            <span class="board__dot" />
            <span class="board__label">{{ n.address }}</span>
          </button>
        </section>

        <!-- 足迹卡片 -->
        <h2 class="section-title mt-4"><FaIcon name="map-location-dot" class="text-[var(--hud-red)]" /> 旅行记录</h2>
        <MasonryGrid :cols="{ xs: 1, sm: 2, md: 3 }" :gap="18">
          <button
            v-for="item in footprintList"
            :key="item.id"
            v-reveal
            class="fp-card"
            @click="active = item"
          >
            <div class="fp-card__img-wrap">
              <img :src="item.cover" :alt="item.title" loading="lazy" class="fp-card__img" />
              <span class="fp-card__date">{{ dayFormat(item.createTime, 'YYYY.MM') }}</span>
            </div>
            <div class="p-4 text-left">
              <p class="fp-card__title">{{ item.title }}</p>
              <p class="fp-card__addr"><FaIcon name="location-dot" /> {{ item.address }}</p>
              <p class="fp-card__desc">{{ item.description }}</p>
            </div>
          </button>
        </MasonryGrid>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="active" class="fixed inset-0 z-[500] flex items-center justify-center bg-black/55 p-4" @click.self="active = null">
          <div class="max-h-[88vh] w-full max-w-2xl overflow-y-auto bg-[var(--hud-panel)] ">
            <div class="relative">
              <img :src="active.cover" :alt="active.title" class="h-56 w-full object-cover md:h-72" />
              <button class="absolute right-4 top-4 flex h-8 w-8 items-center justify-center bg-black/45 text-white" @click="active = null">
                <FaIcon name="xmark" />
              </button>
              <div class="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-5">
                <h3 class="text-xl font-bold text-white">{{ active.title }}</h3>
                <p class="mt-1 text-xs text-white/75">
                  <FaIcon name="location-dot" /> {{ active.address }} · {{ dayFormat(active.createTime) }}
                </p>
              </div>
            </div>

            <div class="p-5">
              <p class="text-sm leading-relaxed text-[var(--hud-text)]">{{ active.description }}</p>

              <div v-if="active.images?.length" class="mt-4 grid grid-cols-2 gap-3">
                <button
                  v-for="(img, i) in active.images"
                  :key="i"
                  class="aspect-video overflow-hidden"
                  @click="previewSrc = img"
                >
                  <img :src="img" alt="" loading="lazy" class="h-full w-full object-cover" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <Transition name="fade">
        <div v-if="previewSrc" class="fixed inset-0 z-[600] flex items-center justify-center bg-black/85 p-6" @click="previewSrc = ''">
          <img :src="previewSrc" alt="" class="max-h-[86vh] max-w-[92vw] object-contain" />
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
.board {
  position: relative;
  height: 360px;
  overflow: hidden;
  border-radius: 0;
  border: 1px solid var(--hud-line);
  background:
    radial-gradient(circle at 22% 24%, rgb(230 57 70 / 16%), transparent 46%),
    radial-gradient(circle at 78% 70%, rgb(200 162 255 / 16%), transparent 46%),
    var(--hud-panel);

  .dark & {
    border-color: var(--hud-line);
    background:
      radial-gradient(circle at 22% 24%, rgb(230 57 70 / 18%), transparent 46%),
      radial-gradient(circle at 78% 70%, rgb(200 162 255 / 16%), transparent 46%),
      var(--hud-panel);
  }

  &__hint {
    position: absolute;
    right: 14px;
    top: 12px;
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    color: var(--hud-sub);
  }

  &__svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  &__node {
    position: absolute;
    transform: translate(-50%, -50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }

  &__dot {
    position: relative;
    width: 12px;
    height: 12px;
    border-radius: 0;
    background-color: var(--hud-red);
    box-shadow: 0 0 0 4px rgb(230 57 70 / 22%);
    transition: all 0.25s;

    &::after {
      content: '';
      position: absolute;
      inset: -6px;
      border-radius: 0;
      border: 1px solid rgb(230 57 70 / 45%);
      animation: fpPulse 2.2s ease-out infinite;
    }
  }

  &__label {
    font-size: 11px;
    color: var(--hud-sub);
    white-space: nowrap;
    transition: color 0.25s;

    .dark & {
      color: var(--hud-sub);
    }
  }

  &__node--hover {
    .board__dot {
      background-color: #f25e62;
      box-shadow: 0 0 0 6px rgb(242 94 98 / 25%);
      transform: scale(1.2);
    }

    .board__label {
      color: var(--hud-red);
      font-weight: 600;
    }
  }
}

@keyframes fpPulse {
  from {
    transform: scale(0.6);
    opacity: 0.9;
  }
  to {
    transform: scale(1.8);
    opacity: 0;
  }
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 18px;
  color: var(--hud-white);
}

.fp-card {
  display: block;
  width: 100%;
  overflow: hidden;
  border-radius: 0;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  transition: all 0.3s cubic-bezier(0.22, 1, 0.36, 1);

  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 18px 34px -18px rgb(0 0 0 / 35%);

    .fp-card__img {
      transform: scale(1.07);
    }
  }

  .dark & {
    border-color: var(--hud-line);
    background-color: var(--hud-panel);
  }

  &__img-wrap {
    position: relative;
    height: 180px;
    overflow: hidden;
  }

  &__img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &__date {
    position: absolute;
    right: 10px;
    top: 10px;
    padding: 3px 10px;
    border-radius: 0;
    font-size: 11px;
    color: #fff;
    background-color: rgb(0 0 0 / 40%);
    backdrop-filter: blur(4px);
  }

  &__title {
    font-size: 15px;
    font-weight: 700;
    color: var(--hud-white);

    .dark & {
      color: #f1f3f5;
    }
  }

  &__addr {
    margin-top: 4px;
    font-size: 12px;
    color: var(--hud-red);
  }

  &__desc {
    margin-top: 8px;
    font-size: 12.5px;
    line-height: 1.7;
    color: var(--hud-sub);

    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
