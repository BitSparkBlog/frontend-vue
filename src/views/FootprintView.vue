<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import * as echarts from 'echarts/core';
import { LinesChart, ScatterChart } from 'echarts/charts';
import { GeoComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import chinaJson from '@/assets/json/china.json';
import { footprintList } from '@/data';
import { siteData } from '@/stores/siteState';
import { dayFormat } from '@/utils/dayFormat';
import { useConfigStore } from '@/stores/config';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import MasonryGrid from '@/components/common/MasonryGrid.vue';
import EmptyState from '@/components/common/EmptyState.vue';

echarts.use([LinesChart, ScatterChart, GeoComponent, TooltipComponent, CanvasRenderer]);
echarts.registerMap('china', chinaJson as never);

const pad = (n: number) => String(n).padStart(2, '0');

/* 家的坐标：后台「个人资料设置」维护，足迹地图的飞线起点 */
const home = computed(() => {
  const { homeLongitude, homeLatitude } = siteData.profile;
  if (
    typeof homeLongitude !== 'number' || typeof homeLatitude !== 'number' ||
    !Number.isFinite(homeLongitude) || !Number.isFinite(homeLatitude)
  ) {
    return null;
  }
  return { longitude: homeLongitude, latitude: homeLatitude };
});

/* ---------------- 详情 ---------------- */
const active = ref<typeof footprintList[number] | null>(null);
const previewSrc = ref('');

/* ---------------- 中国地图：ECharts + 本地 GeoJSON（纯前端可视化，无地图服务/key） ---------------- */
const { isDark } = storeToRefs(useConfigStore());
const mapRef = ref<HTMLElement | null>(null);
let mapChart: echarts.ECharts | null = null;

const markers = computed(() =>
  footprintList.map((f, i) => ({
    id: f.id,
    no: pad(i + 1),
    title: f.title,
    address: f.address,
    date: dayFormat(f.createTime, 'YYYY.MM'),
    value: [f.longitude, f.latitude],
  }))
);

function buildOption() {
  const dark = isDark.value;
  const RED = dark ? '#ff5964' : '#e63946';
  const PANEL = dark ? '#131417' : '#ffffff';
  const LINE = dark ? '#2a2d33' : '#dcdce1';
  const TEXT = dark ? '#e8e8e8' : '#26282d';
  const AREA = dark ? '#1a1c20' : '#f3f4f6';
  const AREA_HOVER = dark ? 'rgba(230,57,70,0.18)' : 'rgba(230,57,70,0.10)';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const origin = home.value;

  /* 飞线：从家发射到每个足迹点，方角尾迹 + 弧线，遵循 HUD 无圆角 */
  const flights = origin
    ? footprintList.map((f) => ({
        coords: [[origin.longitude, origin.latitude], [f.longitude, f.latitude]],
      }))
    : [];

  return {
    backgroundColor: 'transparent',
    animation: false,
    tooltip: {
      trigger: 'item',
      backgroundColor: PANEL,
      borderColor: LINE,
      borderWidth: 1,
      padding: [8, 10],
      textStyle: { color: TEXT, fontFamily: 'monospace', fontSize: 11 },
      formatter: (p: { seriesType?: string; data?: { id?: number; no?: string; title?: string; address?: string; date?: string }; name?: string }) =>
        p.seriesType === 'scatter' && p.data && p.data.id != null
          ? `<b>[ ${p.data.no} ] ${p.data.title}</b><br/>${p.data.date} · ${p.data.address}`
          : String(p.name ?? ''),
    },
    geo: {
      map: 'china',
      roam: true,
      zoom: 1.1,
      scaleLimit: { min: 1, max: 6 },
      itemStyle: { areaColor: AREA, borderColor: LINE, borderWidth: 1 },
      emphasis: {
        itemStyle: { areaColor: AREA_HOVER, borderColor: RED, borderWidth: 1 },
        label: { show: false },
      },
      select: { disabled: true },
      label: { show: false },
    },
    series: [
      /* 飞点：从家沿弧线飞向各足迹点（静态线透明，圆点 + 尾迹） */
      {
        type: 'lines',
        coordinateSystem: 'geo',
        zlevel: 1,
        effect: {
          show: !reduceMotion,
          period: 3,
          trailLength: 0.28,
          symbol: 'circle',
          symbolSize: 2,
          color: RED,
        },
        lineStyle: { color: RED, width: 1, opacity: 0, curveness: 0.22 },
        silent: true,
        data: flights,
      },
      /* 家：空心红方块 + [ HOME ] 标注 */
      {
        type: 'scatter',
        coordinateSystem: 'geo',
        symbol: 'rect',
        symbolSize: 12,
        itemStyle: { color: PANEL, borderColor: RED, borderWidth: 2 },
        label: {
          show: true,
          position: 'bottom',
          distance: 6,
          formatter: '[ HOME ]',
          color: RED,
          fontFamily: 'monospace',
          fontSize: 10,
          fontWeight: 'bold',
        },
        silent: true,
        zlevel: 2,
        data: origin ? [{ value: [origin.longitude, origin.latitude] }] : [],
      },
      /* 足迹点：实心红方块，点击打开详情 */
      {
        type: 'scatter',
        coordinateSystem: 'geo',
        symbol: 'rect',
        symbolSize: 10,
        itemStyle: { color: RED, borderColor: PANEL, borderWidth: 1 },
        label: {
          show: false,
          position: 'right',
          distance: 5,
          formatter: (p: { data?: { no?: string; title?: string } }) => `[${p.data?.no}] ${p.data?.title}`,
          color: TEXT,
          fontFamily: 'monospace',
          fontSize: 10,
        },
        emphasis: {
          scale: false,
          itemStyle: { color: PANEL, borderColor: RED, borderWidth: 2 },
          label: { show: true, color: RED, fontWeight: 'bold' },
        },
        data: markers.value,
        zlevel: 3,
      },
    ],
  };
}

function renderMap() {
  mapChart?.setOption(buildOption(), true);
}

function initMap() {
  if (!mapRef.value) return;
  mapChart = echarts.init(mapRef.value);
  mapChart.on('click', (params) => {
    if (params.seriesType !== 'scatter' || !params.data) return;
    const id = (params.data as { id?: string }).id;
    if (id == null) return; // 家的标记无 id，不打开详情
    active.value = footprintList.find((f) => f.id === id) ?? null;
  });
  renderMap();
}

function onMapResize() {
  mapChart?.resize();
}

onMounted(() => {
  initMap();
  window.addEventListener('resize', onMapResize, { passive: true });
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', onMapResize);
  mapChart?.dispose();
  mapChart = null;
});
watch([isDark, home], renderMap);

useSection('site/footprint');
</script>

<template>
  <div>
    <PageHeroHeader title="足迹" subtitle="去过的地方，都是故事">
      <template #extra>
        <p class="fp-hero__count">
          <span class="fp-hero__id">// TRACK_LOG</span>
          [ {{ pad(footprintList.length) }} SITES ]
        </p>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--wide">
        <!-- 中国地图：ECharts + 本地 GeoJSON -->
        <section class="board hud-frame">
          <header class="board__bar">
            <span class="board__id">// TRACK_GRID</span>
            <span class="board__count">[ 01 HOME → {{ pad(footprintList.length) }} SITES ]</span>
          </header>

          <div ref="mapRef" class="board__canvas" role="img" aria-label="中国足迹地图，点击坐标点查看详情" />
        </section>

        <!-- 旅行记录 -->
        <div class="section-head">
          <span class="section-head__square" aria-hidden="true" />
          <h2 class="section-head__title">旅行记录</h2>
          <span class="section-head__en">// TRACK_LOG</span>
          <span class="section-head__count">[ {{ pad(footprintList.length) }} ITEMS ]</span>
        </div>

        <EmptyState v-if="!footprintList.length" text="暂无旅行足迹" hint="在后台添加足迹后展示" />
        <MasonryGrid v-else :cols="{ xs: 1, sm: 2, md: 3 }" :gap="18">
          <button
            v-for="(item, index) in footprintList"
            :key="item.id"
            v-reveal="{ delay: (index % 6) * 50 }"
            class="fp-card hud-frame"
            @click="active = item"
          >
            <header class="fp-card__head">
              <span class="fp-card__no">[ {{ pad(index + 1) }} ]</span>
              <span class="fp-card__tag">// FP_{{ pad(index + 1) }}</span>
              <span class="fp-card__date">{{ dayFormat(item.createTime, 'YYYY.MM') }}</span>
            </header>

            <div class="fp-card__img-wrap">
              <img :src="item.cover" :alt="item.title" loading="lazy" class="fp-card__img" />
            </div>

            <div class="fp-card__body">
              <p class="fp-card__title">{{ item.title }}</p>
              <p class="fp-card__addr"><AppIcon name="location-dot" :size="12" /> {{ item.address }}</p>
              <p class="fp-card__desc">{{ item.description }}</p>
            </div>
          </button>
        </MasonryGrid>
      </div>
    </div>

    <!-- 详情弹窗：HUD 终端窗口 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="active" class="detail-modal" @click.self="active = null">
          <div class="detail-modal__panel" role="dialog" aria-modal="true" :aria-label="active.title">
            <header class="detail-modal__bar">
              <span class="detail-modal__id">// TRACK_DETAIL</span>
              <button class="detail-modal__close" aria-label="关闭" @click="active = null">
                <AppIcon name="xmark" :size="14" />
              </button>
            </header>

            <div class="detail-modal__content">
              <img :src="active.cover" :alt="active.title" class="detail-modal__cover" />
              <h3 class="detail-modal__title">{{ active.title }}</h3>
              <p class="detail-modal__meta">
                <AppIcon name="location-dot" :size="12" />
                {{ active.address }} · {{ dayFormat(active.createTime) }}
              </p>
              <p class="detail-modal__desc">{{ active.description }}</p>

              <div v-if="active.images?.length" class="detail-modal__gallery">
                <button
                  v-for="(img, i) in active.images"
                  :key="i"
                  class="detail-modal__thumb"
                  :aria-label="`查看图片 ${i + 1}`"
                  @click="previewSrc = img"
                >
                  <img :src="img" alt="" loading="lazy" />
                  <span class="detail-modal__thumb-no">[ {{ pad(i + 1) }} ]</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <Transition name="fade">
        <div v-if="previewSrc" class="preview-modal" @click.self="previewSrc = ''">
          <div class="preview-modal__panel" role="dialog" aria-modal="true" aria-label="图片预览">
            <header class="preview-modal__bar">
              <span class="preview-modal__id">// IMAGE_PREVIEW</span>
              <button class="preview-modal__close" aria-label="关闭" @click="previewSrc = ''">
                <AppIcon name="xmark" :size="14" />
              </button>
            </header>
            <img :src="previewSrc" alt="" class="preview-modal__img" />
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
/* Hero 读数 */
.fp-hero {
  &__count {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);
  }

  &__id {
    color: var(--hud-red);
  }
}

/* 地图板 */
.board {
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);

  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 1px solid var(--hud-line);
  }

  &__id,
  &__count {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);
  }

  &__id {
    color: var(--hud-red);
  }

  &__canvas {
    width: 100%;
    height: 460px;

    @media (max-width: 767px) {
      height: 340px;
    }
  }
}

/* 区块标题 */
.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin: 1.75rem 0 1.25rem;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--hud-line);

  &__square {
    flex: none;
    width: 9px;
    height: 9px;
    background: var(--hud-red);
  }

  &__title {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: var(--hud-white);
  }

  &__en,
  &__count {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);
  }

  &__count {
    margin-left: auto;
    color: var(--hud-red);
  }
}

/* 旅行记录卡：MasonryGrid 的 columns 模式只设 column-gap，纵向间距由卡片 margin 补足 */
.fp-card {
  display: block;
  width: 100%;
  margin-bottom: 18px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  color: var(--hud-text);
  text-align: left;
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    background-color: rgb(230 57 70 / 4%);
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--hud-line);
    font-family: 'SFMono-Regular', Consolas, monospace;
  }

  &__no {
    font-size: 10px;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__tag,
  &__date {
    font-size: 9px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }

  &__date {
    margin-left: auto;
  }

  &__img-wrap {
    height: 170px;
    overflow: hidden;
    border-bottom: 1px solid var(--hud-line);
  }

  &__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &__body {
    padding: 14px 14px 16px;
  }

  &__title {
    font-size: 14px;
    font-weight: 700;
    color: var(--hud-white);
  }

  &__addr {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 6px;
    font-size: 11px;
    color: var(--hud-red);
  }

  &__desc {
    display: -webkit-box;
    overflow: hidden;
    margin-top: 8px;
    font-size: 12.5px;
    line-height: 1.7;
    color: var(--hud-sub);
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
  }
}

/* 详情 / 预览：HUD 终端窗口 */
.detail-modal,
.preview-modal {
  position: fixed;
  z-index: 500;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgb(0 0 0 / 65%);
}

.preview-modal {
  z-index: 600;
}

.detail-modal__panel,
.preview-modal__panel {
  width: 100%;
  max-width: 680px;
  max-height: 88vh;
  overflow-y: auto;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-panel);
  font-family: var(--hud-font);
}

.preview-modal__panel {
  max-width: 92vw;
}

.detail-modal__bar,
.preview-modal__bar {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-bottom: 1px solid var(--hud-line);
  background: var(--hud-panel);
}

.detail-modal__id,
.preview-modal__id {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--hud-red);
}

.detail-modal__close,
.preview-modal__close {
  display: inline-flex;
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--hud-line-2);
  color: var(--hud-sub);
  transition: border-color 0.2s ease, color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    color: var(--hud-red);
  }
}

.detail-modal__content {
  padding: 18px;
}

.detail-modal__cover {
  display: block;
  width: 100%;
  max-height: 300px;
  border: 1px solid var(--hud-line);
  object-fit: cover;
}

.detail-modal__title {
  margin: 16px 0 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--hud-white);
}

.detail-modal__meta {
  display: flex;
  align-items: center;
  gap: 5px;
  margin: 6px 0 0;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  color: var(--hud-sub);
}

.detail-modal__desc {
  margin: 14px 0 0;
  padding-top: 14px;
  border-top: 1px solid var(--hud-line);
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--hud-text);
}

.detail-modal__gallery {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 16px;
}

.detail-modal__thumb {
  position: relative;
  overflow: hidden;
  aspect-ratio: 16 / 9;
  border: 1px solid var(--hud-line);
  transition: border-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.detail-modal__thumb-no {
  position: absolute;
  right: 6px;
  bottom: 6px;
  padding: 2px 5px;
  background: var(--hud-panel);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  color: var(--hud-red);
}

.preview-modal__img {
  display: block;
  max-width: 100%;
  max-height: 78vh;
  margin: 0 auto;
  padding: 16px;
  object-fit: contain;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 767px) {
  .detail-modal__gallery {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .fp-card,
  .detail-modal__thumb,
  .detail-modal__close,
  .preview-modal__close,
  .fade-enter-active,
  .fade-leave-active {
    transition: none;
  }
}
</style>
