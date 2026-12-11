<script setup lang="ts">
import { useSections } from '@/composables/useSection';
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import * as echarts from 'echarts/core';
import { BarChart, TreemapChart, LinesChart, ScatterChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, GeoComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import chinaJson from '@/assets/json/china.json';
import { useConfigStore } from '@/stores/config';
import { siteData } from '@/stores/siteState';
import { getHomeArticles, typedWords, statis, tagList, wallList, friendList } from '@/data';
import Slide from '@/components/home/Slide.vue';
import Swiper from '@/components/home/Swiper.vue';
import TheContainer from '@/components/layout/TheContainer.vue';
import TheSidebar from '@/components/sidebar/TheSidebar.vue';
import CardCard from '@/components/article/CardCard.vue';
import CateCards from '@/components/home/CateCards.vue';
import Pagination from '@/components/common/Pagination.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import AppIcon from '@/components/common/AppIcon.vue';
import heroDark from '@/assets/image/hero_black.jpg';
import heroLight from '@/assets/image/hero_white.jpg';

echarts.use([
  BarChart, TreemapChart, LinesChart, ScatterChart,
  GridComponent, TooltipComponent, GeoComponent, CanvasRenderer,
]);
echarts.registerMap('china', chinaJson as never);

const config = useConfigStore();
const router = useRouter();
/** Hero 背景（slide__bg）：后台按主题上传的图片优先，未配置时回退内置 Hero 图 */
const heroImage = computed(() => {
  const configured = config.isDark
    ? siteData.webConfig.homeBgDark ?? ''
    : siteData.webConfig.homeBgLight ?? '';
  return configured || (config.isDark ? heroDark : heroLight);
});

/** 最新文章条数：桌面 / 移动端分别由后台「显示设置」驱动 */
const mobileQuery = '(max-width: 767px)';
const isMobile = ref(typeof window !== 'undefined' && window.matchMedia(mobileQuery).matches);
const PAGE_SIZE = computed(() => {
  const size = isMobile.value ? config.mobilePageSize : config.pageSize;
  return Math.max(1, size || 5);
});

const page = ref(1);
watch(PAGE_SIZE, () => (page.value = 1));

let mediaQuery: MediaQueryList | undefined;
const syncMobile = (event: MediaQueryListEvent | MediaQueryList) => {
  isMobile.value = event.matches;
};
onMounted(() => {
  mediaQuery = window.matchMedia(mobileQuery);
  syncMobile(mediaQuery);
  mediaQuery.addEventListener('change', syncMobile);
});
onUnmounted(() => mediaQuery?.removeEventListener('change', syncMobile));

/* 异步 section 到位前 articleList 为空，必须用 computed 跟随，不能一次性快照 */
const allArticles = computed(() => getHomeArticles());
const total = computed(() => allArticles.value.length);

const pagedArticles = computed(() => {
  const size = PAGE_SIZE.value;
  const start = (page.value - 1) * size;
  return allArticles.value.slice(start, start + size);
});

/** 站点读数：6 项异量纲指标，横向柱状图 + 对数轴压缩数量级差异 */
const readouts = computed(() => [
  { label: '文章', value: statis.articleCount ?? 0, display: String(statis.articleCount ?? 0) },
  { label: '评论', value: statis.commentCount ?? 0, display: String(statis.commentCount ?? 0) },
  { label: '标签', value: statis.tagCount ?? 0, display: String(statis.tagCount ?? 0) },
  { label: '友链', value: statis.friendCount ?? 0, display: String(statis.friendCount ?? 0) },
  {
    label: '字数',
    value: statis.totalWords ?? 0,
    display: `${((statis.totalWords ?? 0) / 10000).toFixed(1)}w`,
  },
  { label: '运行', value: statis.runDays ?? 0, display: String(statis.runDays ?? 0) },
]);

/** 站点读数：统计全为 0 时不再展示一排假零 */
const hasStats = computed(
  () =>
    statis.articleCount > 0 ||
    statis.commentCount > 0 ||
    statis.tagCount > 0 ||
    statis.friendCount > 0
);

/* ---------------- 图表通用 ---------------- */
const statChartRef = ref<HTMLElement | null>(null);
const tagChartRef = ref<HTMLElement | null>(null);
let statChart: echarts.ECharts | null = null;
let tagChart: echarts.ECharts | null = null;

function chartPalette() {
  const dark = config.isDark;
  return {
    dark,
    sub: dark ? '#888a90' : '#6b7280',
    line: dark ? '#26282d' : '#dcdce1',
    text: dark ? '#e8e8e8' : '#26282d',
    panel: dark ? '#131417' : '#ffffff',
    accent: dark ? '#ff5964' : '#e63946',
  };
}

/* 站点读数：6 项异量纲指标，横向柱状图 + 对数轴压缩数量级差异 */
interface BarParam {
  dataIndex: number;
}

function buildStatOption() {
  const { sub, line, text, panel, accent } = chartPalette();
  /* log 轴不接受 0，过滤空指标；显示文本用 display，柱长用原始 value */
  const data = readouts.value.filter((item) => item.value > 0);

  return {
    backgroundColor: 'transparent',
    animation: false,
    grid: { left: 8, right: 58, top: 8, bottom: 8, containLabel: true },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: panel,
      borderColor: line,
      borderWidth: 1,
      textStyle: { color: text, fontSize: 11, fontFamily: 'monospace' },
      formatter: (params: BarParam[]) =>
        `${params[0] ? data[params[0].dataIndex]?.label : ''} : ${data[params[0]?.dataIndex]?.display ?? ''}`,
    },
    xAxis: {
      type: 'log',
      splitLine: { lineStyle: { color: line, type: 'dashed' } },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: sub, fontSize: 10, fontFamily: 'monospace' },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: data.map((item) => item.label),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: sub, fontSize: 11, fontFamily: 'monospace' },
    },
    series: [
      {
        type: 'bar',
        data: data.map((item) => item.value),
        barWidth: 12,
        itemStyle: { color: accent, borderRadius: 0 },
        label: {
          show: true,
          position: 'right',
          color: text,
          fontSize: 11,
          fontFamily: 'monospace',
          formatter: (param: BarParam) => data[param.dataIndex]?.display ?? '',
        },
      },
    ],
  };
}

function renderStatChart() {
  statChart?.setOption(buildStatOption(), true);
}

/* 标签索引：文章数降序取 Top 12，面积映射数量级 */
const MAX_TAGS = 12;
const tagTiles = computed(() =>
  [...tagList]
    .filter((t) => (t.articleCount ?? 0) > 0)
    .sort((a, b) => (b.articleCount ?? 0) - (a.articleCount ?? 0))
    .slice(0, MAX_TAGS),
);

interface TileParam {
  name: string;
  value: number;
}

function buildTagOption() {
  const { dark, line, text, panel, accent } = chartPalette();
  const tileBg = dark ? '#1e222b' : '#f4f4f6';

  return {
    backgroundColor: 'transparent',
    animation: false,
    tooltip: {
      trigger: 'item',
      backgroundColor: panel,
      borderColor: line,
      borderWidth: 1,
      textStyle: { color: text, fontSize: 11, fontFamily: 'monospace' },
      formatter: (p: TileParam) => `${p.name} : ${p.value} ARTICLES`,
    },
    series: [
      {
        type: 'treemap',
        cursor: 'pointer',
        roam: false,
        nodeClick: false,
        breadcrumb: { show: false },
        leafDepth: 1,
        upperLabel: { show: false },
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        label: {
          show: true,
          formatter: (p: TileParam) => `${p.name}\n${p.value}`,
          color: text,
          fontSize: 11,
          lineHeight: 15,
          fontFamily: 'monospace',
          overflow: 'truncate',
        },
        itemStyle: { borderColor: panel, borderWidth: 2 },
        emphasis: { itemStyle: { borderColor: accent, borderWidth: 2 } },
        data: tagTiles.value.map((t, i) => ({
          id: t.id,
          name: t.name,
          value: t.articleCount ?? 0,
          itemStyle: { color: i === 0 ? accent : tileBg, borderColor: panel, borderWidth: 2 },
          label: { color: i === 0 ? '#ffffff' : text },
        })),
      },
    ],
  };
}

function renderTagChart() {
  tagChart?.setOption(buildTagOption(), true);
}

function onTagClick(params: { data?: unknown }) {
  const id = (params.data as { id?: string } | undefined)?.id;
  if (id) void router.push(`/tag/${id}`);
}

/* ---------------- 访客地图：粒子从各访客坐标射向家（后台个人资料设置的坐标） ---------------- */
const geoMapRef = ref<HTMLElement | null>(null);
let geoChart: echarts.ECharts | null = null;
/** 返回浅拷贝：siteData.visitorGeoList 由 splice 原地更新（引用不变），
 *  若直接返回原数组，watch 会因新旧引用相同而不触发，导致地图从不初始化。 */
const visitorPoints = computed(() => [...(siteData.visitorGeoList ?? [])]);
const totalVisitors = computed(() => visitorPoints.value.reduce((sum, p) => sum + p.visitors, 0));

/** 家的坐标：后台个人资料设置维护，与足迹地图同源 */
const homeCoord = computed(() => {
  const { homeLongitude, homeLatitude } = siteData.profile;
  if (
    typeof homeLongitude !== 'number' || typeof homeLatitude !== 'number' ||
    !Number.isFinite(homeLongitude) || !Number.isFinite(homeLatitude)
  ) {
    return null;
  }
  return [homeLongitude, homeLatitude] as [number, number];
});

function buildGeoOption() {
  const { dark, line, text, panel, accent } = chartPalette();
  const area = dark ? '#1a1c20' : '#f3f4f6';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const origin = homeCoord.value;
  const points = visitorPoints.value;

  // 飞线：访客坐标 → 家（与足迹地图方向相反），静态线透明只留粒子尾迹
  const flights = origin
    ? points.map((p) => ({ coords: [[p.longitude, p.latitude], origin] }))
    : [];

  return {
    backgroundColor: 'transparent',
    animation: false,
    tooltip: {
      trigger: 'item',
      backgroundColor: panel,
      borderColor: line,
      borderWidth: 1,
      padding: [8, 10],
      textStyle: { color: text, fontFamily: 'monospace', fontSize: 11 },
      formatter: (p: { seriesType?: string; data?: { visitors?: number; value?: number[] }; name?: string }) =>
        p.seriesType === 'scatter' && p.data && p.data.visitors != null
          ? `[ ${p.data.visitors} ] 位访客 · ${p.data.value?.[0]}, ${p.data.value?.[1]}`
          : String(p.name ?? ''),
    },
    geo: {
      map: 'china',
      roam: false,
      zoom: 1.1,
      itemStyle: { areaColor: area, borderColor: line, borderWidth: 1 },
      emphasis: { itemStyle: { areaColor: 'rgba(230,57,70,0.12)', borderColor: accent, borderWidth: 1 }, label: { show: false } },
      select: { disabled: true },
      label: { show: false },
    },
    series: [
      {
        type: 'lines',
        coordinateSystem: 'geo',
        zlevel: 1,
        effect: {
          show: !reduceMotion,
          period: 3,
          trailLength: 0.28,
          symbol: 'rect',
          symbolSize: 1,
          color: accent,
        },
        lineStyle: { color: accent, width: 1, opacity: 0, curveness: 0.22 },
        silent: true,
        data: flights,
      },
      {
        type: 'scatter',
        coordinateSystem: 'geo',
        symbol: 'rect',
        symbolSize: 9,
        itemStyle: { color: panel, borderColor: accent, borderWidth: 2 },
        label: {
          show: true,
          position: 'bottom',
          distance: 6,
          formatter: '[ HOME ]',
          color: accent,
          fontFamily: 'monospace',
          fontSize: 10,
          fontWeight: 'bold',
        },
        silent: true,
        zlevel: 2,
        data: origin ? [{ value: origin }] : [],
      },
      {
        type: 'scatter',
        coordinateSystem: 'geo',
        symbol: 'rect',
        symbolSize: 3,
        itemStyle: { color: accent, borderColor: panel, borderWidth: 1 },
        emphasis: { scale: false, itemStyle: { color: panel, borderColor: accent, borderWidth: 2 } },
        zlevel: 3,
        data: points.map((p) => ({ value: [p.longitude, p.latitude, p.visitors], visitors: p.visitors })),
      },
    ],
  };
}

function renderGeoMap() {
  geoChart?.setOption(buildGeoOption(), true);
}

function resizeCharts() {
  statChart?.resize();
  tagChart?.resize();
  geoChart?.resize();
}

onMounted(() => {
  if (statChartRef.value) {
    statChart = echarts.init(statChartRef.value);
    renderStatChart();
  }
  if (tagChartRef.value) {
    tagChart = echarts.init(tagChartRef.value);
    renderTagChart();
    tagChart.on('click', onTagClick);
  }
  if (geoMapRef.value && visitorPoints.value.length) {
    geoChart = echarts.init(geoMapRef.value);
    renderGeoMap();
  }
  window.addEventListener('resize', resizeCharts, { passive: true });
});
onUnmounted(() => {
  window.removeEventListener('resize', resizeCharts);
  statChart?.dispose();
  tagChart?.dispose();
  geoChart?.dispose();
  statChart = null;
  tagChart = null;
  geoChart = null;
});
watch([() => config.isDark, hasStats, readouts], async () => {
  await nextTick();
  if (!hasStats.value) {
    statChart?.dispose();
    statChart = null;
    return;
  }
  if (!statChart && statChartRef.value) statChart = echarts.init(statChartRef.value);
  renderStatChart();
});
watch([() => config.isDark, tagTiles], async () => {
  await nextTick();
  if (!tagTiles.value.length) {
    tagChart?.dispose();
    tagChart = null;
    return;
  }
  if (!tagChart && tagChartRef.value) {
    tagChart = echarts.init(tagChartRef.value);
    tagChart.on('click', onTagClick);
  }
  renderTagChart();
});
watch([() => config.isDark, visitorPoints, homeCoord], async () => {
  await nextTick();
  if (!visitorPoints.value.length || !homeCoord.value) {
    geoChart?.dispose();
    geoChart = null;
    return;
  }
  // v-if 刚变 true 时容器可能还没挂载，nextTick 后仍取不到则延后一帧再试
  if (!geoMapRef.value) {
    await nextTick();
  }
  if (!geoMapRef.value) return;
  if (!geoChart) geoChart = echarts.init(geoMapRef.value);
  renderGeoMap();
});

/** 留言速览：取最新 3 条 */
const wallPeek = computed(() => wallList.slice(0, 3));

/** 友链索引：最多 6 条，真实数据为空时不渲染 */
const friendPeek = computed(() => friendList.slice(0, 6));
const hostOf = (url: string) => url.replace(/^https?:\/\//, '').split('/')[0];
const pad = (n: number) => String(n).padStart(2, '0');

useSections([
  'site/articleList',
  'site/tagList',
  'site/wall',
  'site/friend',
  'site/visitorGeoList',
  'site/typedWords',
  'site/statis',
  'site/swiper',
]);
</script>

<template>
  <div>
    <!-- Hero -->
    <Slide
      :image="heroImage"
      :full-image="config.fullImage"
      hero
      :subtitle-words="typedWords"
    />

    <TheContainer>
      <div class="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
        <!-- 主内容 -->
        <div class="min-w-0">
          <!-- 轮播：全端展示；640~767 容器不留边、这里补 10px -->
          <div class="mb-5 px-0 sm:px-2.5 md:px-0">
            <Swiper />
          </div>

          <!-- 分类入口：放在最新文章之前，桌面 3 列 / 手机 2 列 -->
          <div class="md:px-0">
            <CateCards />
          </div>

          <!-- 标题行：参考深色状态标签（红方块 + 中文 + 绿点状态词），篇数留在标签外右侧 -->
          <div class="mb-4 flex items-center justify-between gap-3  md:px-0">
            <div class="section-tag">
              <span class="section-tag__square" aria-hidden="true" />
              <span class="section-tag__title">最新文章</span>
              <span class="section-tag__status">
                <span class="section-tag__dot" aria-hidden="true" />
                LATEST
              </span>
            </div>
            <span class="section-tag__count">共 {{ total }} 篇</span>
          </div>

          <!-- 文章列表：长条文字卡，一行一条 -->
          <template v-if="pagedArticles.length">
            <!-- 手机单列、桌面两列；卡间距 14px 对齐参考图，桌面贴版心 -->
            <div class="grid grid-cols-1 gap-3.5 md:grid-cols-2 md:px-0">
              <CardCard
                v-for="item in pagedArticles"
                :key="item.id"
                v-reveal
                :article="item"
              />
            </div>

            <Pagination :current="page" :total="total" :page-size="PAGE_SIZE" @change="(p) => (page = p)" />
          </template>

          <EmptyState v-else text="还没有文章哦" hint="发布第一篇文章后展示" />

          <!-- ===== 收尾版块：读数 → 标签 → 留言 → 友链 → 赞助 ===== -->
          <div class="mt-9 flex flex-col gap-9 md:px-0">
            <!-- 01 数据读数条 -->
            <section class="home-block" v-reveal>
              <div class="section-tag">
                <span class="section-tag__square" aria-hidden="true" />
                <span class="section-tag__title">站点读数</span>
                <span class="section-tag__status">
                  <span class="section-tag__dot" aria-hidden="true" />
                  TELEMETRY
                </span>
              </div>
              <div
                v-if="hasStats"
                ref="statChartRef"
                class="home-readout"
                role="img"
                aria-label="站点数据柱状图"
              />
              <EmptyState v-else compact text="站点读数尚未生成" hint="发布内容后自动汇总" />
            </section>

            <!-- 02 标签索引 -->
            <section class="home-block" v-reveal>
              <RouterLink to="/tags" class="section-tag">
                <span class="section-tag__square" aria-hidden="true" />
                <span class="section-tag__title">标签索引</span>
                <span class="section-tag__status">
                  <span class="section-tag__dot" aria-hidden="true" />
                  INDEX
                </span>
              </RouterLink>
              <div
                v-if="tagTiles.length"
                ref="tagChartRef"
                class="home-tags"
                role="img"
                :aria-label="`标签文章数矩形树图，共 ${tagTiles.length} 个标签，点击色块进入标签页`"
              />
              <EmptyState v-else compact text="暂无标签索引" hint="给文章添加标签后自动汇总" />
              <RouterLink v-if="tagTiles.length" to="/tags" class="home-tags__more">
                [ 查看全部标签 / {{ pad(tagList.length) }} ]
              </RouterLink>
            </section>

            <!-- 03 留言速览 -->
            <section class="home-block" v-reveal>
              <RouterLink to="/wall" class="section-tag">
                <span class="section-tag__square" aria-hidden="true" />
                <span class="section-tag__title">留言速览</span>
                <span class="section-tag__status">
                  <span class="section-tag__dot" aria-hidden="true" />
                  WALL
                </span>
              </RouterLink>
              <div v-if="wallPeek.length" class="home-wall">
                <RouterLink v-for="w in wallPeek" :key="w.id" to="/wall" class="home-wall__card hud-frame">
                  <div class="home-wall__head">
                    <span class="home-wall__name">{{ w.name }}</span>
                    <span class="home-wall__addr">{{ w.address }}</span>
                  </div>
                  <p class="home-wall__text">{{ w.content }}</p>
                  <span class="home-wall__time">{{ w.createTime.slice(0, 10) }}</span>
                </RouterLink>
              </div>
              <EmptyState v-else text="暂无留言" hint="去留言墙留下第一条" />
            </section>

            <!-- 04 访客地图：粒子从各访客坐标射向家（后台个人资料坐标） -->
            <section class="home-block" v-reveal>
              <RouterLink to="/footprint" class="section-tag">
                <span class="section-tag__square" aria-hidden="true" />
                <span class="section-tag__title">访客地图</span>
                <span class="section-tag__status">
                  <span class="section-tag__dot" aria-hidden="true" />
                  VISITORS
                </span>
              </RouterLink>
              <div v-if="visitorPoints.length && homeCoord" class="home-geo hud-frame">
                <header class="home-geo__bar">
                  <span class="home-geo__id">// GEO_TRACE</span>
                  <span class="home-geo__count">[ {{ pad(visitorPoints.length) }} NODES · {{ totalVisitors }} VISITS ]</span>
                </header>
                <div
                  ref="geoMapRef"
                  class="home-geo__canvas"
                  role="img"
                  aria-label="访客来源地图，粒子从访客坐标射向家的坐标"
                />
              </div>
              <EmptyState
                v-else
                text="访客地图暂无数据"
                hint="在后台系统设置配置高德密钥后，访客登记时会自动解析坐标"
              />
            </section>

            <!-- 05 友链索引：与友链页的完整卡片不同，这里做紧凑终端目录 -->
            <section class="home-block" v-reveal>
              <RouterLink to="/friend" class="section-tag">
                <span class="section-tag__square" aria-hidden="true" />
                <span class="section-tag__title">友链索引</span>
                <span class="section-tag__status">
                  <span class="section-tag__dot" aria-hidden="true" />
                  LINKS
                </span>
              </RouterLink>

              <div v-if="friendPeek.length" class="home-links">
                <a
                  v-for="(friend, index) in friendPeek"
                  :key="friend.id"
                  :href="friend.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="home-links__item hud-frame"
                >
                  <span class="home-links__idx">[ {{ pad(index + 1) }} ]</span>
                  <span class="home-links__body">
                    <span class="home-links__name">{{ friend.name }}</span>
                    <span class="home-links__desc">{{ friend.description }}</span>
                  </span>
                  <span class="home-links__meta">
                    <span class="home-links__host">{{ hostOf(friend.url) }}</span>
                    <AppIcon name="arrow-up-right" :size="13" class="home-links__arrow" />
                  </span>
                </a>
              </div>
              <EmptyState v-else text="暂无友链" hint="在后台添加友链后展示" />

              <RouterLink v-if="friendPeek.length" to="/friend" class="home-links__more">
                [ 查看全部友链 / {{ pad(friendList.length) }} ]
              </RouterLink>
            </section>

            <!-- 05 赞助 CTA 条 -->
            <RouterLink to="/sponsors" class="home-cta hud-frame" v-reveal>
              <span class="home-cta__tag">[ SUPPORT ]</span>
              <span class="home-cta__text">如果文章对你有帮助，可以请作者喝杯咖啡</span>
              <span class="home-cta__arrow"><AppIcon name="ri-arrow-right-up-line" :size="16" /></span>
            </RouterLink>
          </div>
        </div>

        <!-- 侧边栏 -->
        <TheSidebar />
      </div>
    </TheContainer>
  </div>
</template>

<style scoped lang="scss">
/* 收尾版块统一头：section-tag 作为 RouterLink 时去掉全局链接装饰 */
.home-block > .section-tag {
  text-decoration: none;

  &:hover {
    border-color: var(--hud-red);

    .section-tag__title {
      color: var(--hud-red);
    }
  }
}

/* 01 站点读数柱状图：对数轴压缩数量级，容器沿用面板硬边 */
.home-readout {
  margin-top: 14px;
  width: 100%;
  height: 240px;
  border: 1px solid var(--hud-line);
  background: var(--hud-panel);

  @media (max-width: 767px) {
    height: 210px;
  }
}

/* 02 标签索引矩形树图：面积映射文章数，色块可点击 */
.home-tags {
  margin-top: 14px;
  width: 100%;
  height: 260px;
  border: 1px solid var(--hud-line);
  background: var(--hud-panel);
  cursor: pointer;

  @media (max-width: 767px) {
    height: 220px;
  }

  &__more {
    display: inline-block;
    margin-top: 12px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-sub);
    text-decoration: none;

    &:hover,
    &:focus-visible {
      color: var(--hud-red);
    }

    &:focus-visible {
      outline: 2px solid var(--hud-red);
      outline-offset: 2px;
    }
  }
}

/* 03 留言速览：三列 HUD 面板卡 */
.home-wall {
  margin-top: 14px;
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;

  &__card {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 14px 16px;
    border: 1px solid var(--hud-line);
    background: var(--hud-panel);
    text-decoration: none;
    transition: border-color 0.18s ease;

    &:hover {
      border-color: var(--hud-red);
    }
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__name {
    font-size: 12px;
    font-weight: 700;
    color: var(--hud-white);
    white-space: nowrap;
  }

  &__addr {
    margin-left: auto;
    font-size: 10px;
    color: var(--hud-sub);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__text {
    flex: 1;
    margin: 12px 0;
    font-size: 13px;
    line-height: 1.6;
    color: var(--hud-text);
  }

  &__time {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
  }
}

/* 04 访客地图：中国地图 + 粒子飞线，硬边面板 */
.home-geo {
  margin-top: 14px;
  border: 1px solid var(--hud-line);
  background: var(--hud-panel);

  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 1px solid var(--hud-line);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.1em;
  }

  &__id {
    color: var(--hud-red);
  }

  &__count {
    color: var(--hud-sub);
  }

  &__canvas {
    width: 100%;
    height: 420px;

    @media (max-width: 767px) {
      height: 320px;
    }
  }
}

/* 05 友链索引：紧凑终端目录，与友链页完整卡片形成密度对比 */
.home-links {
  margin-top: 14px;
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;

  &__item {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 12px;
    padding: 13px 15px;
    border: 1px solid var(--hud-line);
    background-color: var(--hud-panel); /* 用长写，避免覆盖 .hud-frame 的网格底 */
    color: var(--hud-text);
    text-decoration: none;
    transition: border-color 0.18s ease, background-color 0.18s ease;

    &:hover,
    &:focus-visible {
      border-color: var(--hud-red);

      .home-links__name,
      .home-links__arrow {
        color: var(--hud-red);
      }
    }

    &:focus-visible {
      outline: 2px solid var(--hud-red);
      outline-offset: 2px;
    }
  }

  &__idx {
    flex: none;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-red);
  }

  &__body {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 3px;
  }

  &__name {
    font-size: 13px;
    font-weight: 700;
    color: var(--hud-white);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    transition: color 0.18s ease;
  }

  &__desc {
    font-size: 11px;
    color: var(--hud-sub);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__meta {
    display: flex;
    flex: none;
    align-items: center;
    gap: 8px;
    max-width: 45%;
  }

  &__host {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__arrow {
    display: inline-flex;
    color: var(--hud-sub);
    transition: color 0.18s ease, transform 0.18s ease;

    .home-links__item:hover & {
      transform: translate(2px, -2px);
    }
  }

  &__more {
    display: inline-block;
    margin-top: 12px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-sub);
    text-decoration: none;
    transition: color 0.18s ease;

    &:hover,
    &:focus-visible {
      color: var(--hud-red);
    }

    &:focus-visible {
      outline: 2px solid var(--hud-red);
      outline-offset: 2px;
    }
  }
}

/* 04 赞助 CTA 条：单行横幅，右箭头 hover 变红 */
.home-cta {
  margin-top: 2px;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  border: 1px solid var(--hud-line);
  background: var(--hud-panel);
  text-decoration: none;
  transition: border-color 0.18s ease;

  &:hover {
    border-color: var(--hud-red);

    .home-cta__arrow {
      color: var(--hud-red);
      transform: translate(2px, -2px);
    }
  }

  &__tag {
    flex: none;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--hud-red);
  }

  &__text {
    flex: 1;
    font-size: 13px;
    color: var(--hud-text);
  }

  &__arrow {
    flex: none;
    display: inline-flex;
    color: var(--hud-sub);
    transition: color 0.18s ease, transform 0.18s ease;
  }
}

@media (min-width: 640px) {
  .home-wall {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .home-links {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-wall__card,
  .home-links__item,
  .home-links__name,
  .home-links__arrow,
  .home-links__more,
  .home-cta,
  .home-cta__arrow {
    transition: none;
  }
}
</style>
