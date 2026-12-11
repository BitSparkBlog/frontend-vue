<script setup lang="ts">
import { useSections } from '@/composables/useSection';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import * as echarts from 'echarts/core';
import { PieChart } from 'echarts/charts';
import { TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { statis, cateList, tagList, getArchive, getSiteStartDate, articleList } from '@/data';
import { getRunTime } from '@/utils/dayFormat';
import { useConfigStore } from '@/stores/config';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import EmptyState from '@/components/common/EmptyState.vue';
echarts.use([PieChart, TooltipComponent, LegendComponent, CanvasRenderer]);

const heroImage = '/images/bg/xueshan1.png';
const pad = (n: number) => String(n).padStart(2, '0');

/* ---------------- 指标卡 ---------------- */
const metrics = computed(() => [
  { label: '文章总数', value: statis.articleCount, icon: 'ri-file-list-3-line', suffix: '篇' },
  { label: '评论总数', value: statis.commentCount, icon: 'comments', suffix: '条' },
  { label: '分类总数', value: statis.cateCount, icon: 'ri-node-tree', suffix: '个' },
  { label: '友链总数', value: statis.friendCount, icon: 'link', suffix: '个' },
]);

/* 建站时间可在后台修改，运行天数需跟随单一数据源即时更新 */
const runtime = computed(() => getRunTime(getSiteStartDate()));

/* ---------------- 主题：饼图为 canvas，需读取具体色值并跟随深浅主题 ---------------- */
const { isDark } = storeToRefs(useConfigStore());

/* ---------------- 饼图 ---------------- */
const chartRef = ref<HTMLElement | null>(null);
let chart: echarts.ECharts | null = null;

const cateStats = computed(() =>
  cateList
    .map((c) => ({ name: c.name, value: c.articleCount ?? 0 }))
    .sort((a, b) => b.value - a.value)
);

/* 红色系单色阶 + 中性灰收尾，遵循黑白红主色；深浅各一套保证对比度 */
const PIE_LIGHT = ['#e63946', '#c62a38', '#a3232f', '#7d1d27', '#5c222a', '#8a8f98', '#b7bcc4'];
const PIE_DARK = ['#ff5964', '#e63946', '#c93945', '#a82f3a', '#852932', '#9aa0aa', '#6b7280'];

function applyChartOption() {
  if (!chart) return;
  const dark = isDark.value;
  const sub = dark ? '#888a90' : '#6b7280';
  const panel = dark ? '#131417' : '#ffffff';
  const line = dark ? '#26282d' : '#dcdce1';
  const text = dark ? '#e8e8e8' : '#26282d';
  const palette = dark ? PIE_DARK : PIE_LIGHT;

  chart.setOption(
    {
      color: cateStats.value.map((_, i) => palette[i % palette.length]),
      tooltip: {
        trigger: 'item',
        backgroundColor: panel,
        borderColor: line,
        borderWidth: 1,
        padding: [8, 12],
        textStyle: { color: text, fontSize: 12, fontFamily: 'monospace' },
        formatter: '{b}: {c} 篇 ({d}%)',
      },
      legend: {
        bottom: 0,
        icon: 'rect',
        itemWidth: 10,
        itemHeight: 10,
        itemGap: 14,
        textStyle: { color: sub, fontSize: 11, fontFamily: 'monospace' },
      },
      series: [
        {
          name: '分类文章数',
          type: 'pie',
          radius: ['42%', '72%'],
          center: ['50%', '44%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: panel, borderWidth: 2, borderRadius: 0 },
          label: { show: false },
          emphasis: {
            label: { show: true, fontSize: 13, fontWeight: 'bold', color: text, formatter: '{b}\n{c} 篇' },
            scale: false,
          },
          labelLine: { show: false },
          data: cateStats.value,
        },
      ],
    },
    true
  );
}

function initChart() {
  if (!chartRef.value) return;
  chart = echarts.init(chartRef.value);
  applyChartOption();
}

function onResize() {
  chart?.resize();
}

onMounted(() => {
  initChart();
  window.addEventListener('resize', onResize, { passive: true });
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize);
  chart?.dispose();
  chart = null;
});
/* 分类为空时图表容器不渲染；数据到位后需等 DOM 更新再初始化 */
watch([isDark, cateStats], async () => {
  await nextTick();
  if (cateStats.value.length && !chart) initChart();
  applyChartOption();
});

/* ---------------- 标签统计 ---------------- */
const tagStats = computed(() => tagList.slice(0, 24));

/* ---------------- 归档 ---------------- */
const archive = computed(() => getArchive());
const openKeys = ref<string[]>([getArchive()[0]?.label ?? '']);
function toggle(key: string) {
  if (openKeys.value.includes(key)) openKeys.value = openKeys.value.filter((k) => k !== key);
  else openKeys.value.push(key);
}

const totalWords = computed(() =>
  articleList.reduce((sum, a) => sum + (a.content?.replace(/\s+/g, '').length ?? 0), 0)
);

/** 次级指标：与上方「文章/评论/分类/友链」区分层级，用数据带而不是卡片 */
const vitals = computed(() => [
  { value: runtime.value.totalDays, label: 'RUN_DAYS / 已运行天数' },
  { value: `${Math.round(totalWords.value / 1000)}k`, label: 'TOTAL_WORDS / 累计字数' },
  { value: tagList.length, label: 'TAGS / 标签数量' },
  { value: archive.value.length, label: 'ARCHIVES / 归档月份' },
]);

useSections([
  'site/statis',
  'site/siteStartDate',
  'site/cateList',
  'site/articleList',
  'site/tagList',
]);
</script>

<template>
  <div>
    <PageHeroHeader title="数据统计" subtitle="博客运营数据一览 · 实时指标与内容档案" :image="heroImage">
      <template #extra>
        <p class="data-hero__count">
          <span class="data-hero__id">// DATA_CENTER</span>
          [ {{ pad(statis.articleCount) }} ARTICLES · {{ pad(statis.cateCount) }} CATES · {{ pad(tagList.length) }} TAGS ]
        </p>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--wide">
        <!-- 一级指标：HUD 计量块 -->
        <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div
            v-for="(item, i) in metrics"
            :key="item.label"
            v-reveal="{ delay: i * 60 }"
            class="metric-card hud-frame"
          >
            <span class="metric-card__icon"><AppIcon :name="item.icon" /></span>
            <div class="metric-card__body">
              <p class="metric-card__val">
                {{ item.value }}<span class="metric-card__unit">{{ item.suffix }}</span>
              </p>
              <p class="metric-card__label">
                <span class="metric-card__no">[ {{ pad(i + 1) }} ]</span>{{ item.label }}
              </p>
            </div>
          </div>
        </div>

        <!-- 次级指标：一条带分隔线的数据带，层级退到第二层 -->
        <div class="vitals mt-5">
          <div v-for="v in vitals" :key="v.label" class="vitals__item">
            <p class="vitals__val">{{ v.value }}</p>
            <p class="vitals__label">{{ v.label }}</p>
          </div>
        </div>

        <!-- 分类分布 + 标签统计 -->
        <div class="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section class="data-panel hud-frame">
            <header class="data-panel__head">
              <span class="data-panel__square" aria-hidden="true" />
              <h3 class="data-panel__name">分类文章分布</h3>
              <span class="data-panel__en">// CATE_DIST</span>
              <span class="data-panel__count">[ {{ pad(cateStats.length) }} ]</span>
            </header>
            <EmptyState v-if="!cateStats.length" compact text="暂无分类数据" hint="创建分类并发布文章后生成分布" />
            <div v-else ref="chartRef" class="chart" />
          </section>

          <section class="data-panel hud-frame">
            <header class="data-panel__head">
              <span class="data-panel__square" aria-hidden="true" />
              <h3 class="data-panel__name">标签文章数</h3>
              <span class="data-panel__en">// TAG_COUNT</span>
              <span class="data-panel__count">[ {{ pad(tagStats.length) }} ]</span>
            </header>
            <EmptyState v-if="!tagStats.length" compact text="暂无标签统计" hint="给文章添加标签后生成" />
            <div v-else class="data-panel__tags">
              <RouterLink
                v-for="(tag, index) in tagStats"
                :key="tag.id"
                :to="`/tag/${tag.id}`"
                v-reveal="{ delay: (index % 12) * 25 }"
                class="tag-chip"
              >
                <span class="tag-chip__no">{{ pad(index + 1) }}</span>
                <span class="tag-chip__name">{{ tag.name }}</span>
                <span class="tag-chip__count">[ {{ tag.articleCount }} ]</span>
                <AppIcon name="arrow-up-right" :size="10" class="tag-chip__arrow" />
              </RouterLink>
            </div>
          </section>
        </div>

        <!-- 归档 -->
        <section class="data-panel hud-frame mt-6">
          <header class="data-panel__head">
            <span class="data-panel__square" aria-hidden="true" />
            <h3 class="data-panel__name">文章归档</h3>
            <span class="data-panel__en">// ARCHIVE</span>
            <span class="data-panel__count">[ {{ pad(archive.length) }} ]</span>
          </header>

          <EmptyState v-if="!archive.length" compact text="暂无文章归档" hint="发布文章后按月归档" />
          <div v-else class="archive">
            <div v-for="(group, gi) in archive" :key="group.label" class="archive-group">
              <button
                class="archive-head"
                :aria-expanded="openKeys.includes(group.label)"
                @click="toggle(group.label)"
              >
                <span class="archive-head__no">[ {{ pad(gi + 1) }} ]</span>
                <AppIcon
                  name="angle-right"
                  class="archive-head__arrow"
                  :class="{ 'is-open': openKeys.includes(group.label) }"
                />
                <span class="archive-head__label">{{ group.label }}</span>
                <span class="archive-head__meta">
                  {{ pad(group.articles.length) }} 篇 · {{ (group.words / 1000).toFixed(1) }}k 字
                </span>
              </button>

              <Transition name="accordion">
                <ul v-show="openKeys.includes(group.label)" class="archive-list">
                  <li v-for="a in group.articles" :key="a.id" class="archive-item">
                    <RouterLink :to="`/article/${a.id}`" class="archive-item__link">{{ a.title }}</RouterLink>
                    <span class="archive-item__date">{{ a.createTime.slice(5, 10) }}</span>
                  </li>
                </ul>
              </Transition>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.data-hero {
  &__count {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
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

/* 一级指标：HUD 计量块。无阴影、无位移动画，hover 只做边框 + 淡红底 */
.metric-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 92px;
  padding: 16px 18px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  font-family: var(--hud-font);
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover,
  &:focus-within {
    border-color: var(--hud-red);
    background-color: rgb(230 57 70 / 5%);
  }

  &__icon {
    display: inline-flex;
    flex: none;
    width: 40px;
    height: 40px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-line-2);
    color: var(--hud-red);
    font-size: 18px;
  }

  &__body {
    min-width: 0;
  }

  &__val {
    display: flex;
    align-items: baseline;
    gap: 5px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 26px;
    font-weight: 700;
    line-height: 1.1;
    color: var(--hud-red);
    font-variant-numeric: tabular-nums;
  }

  &__unit {
    font-size: 11px;
    font-weight: 400;
    color: var(--hud-sub);
  }

  &__label {
    margin-top: 5px;
    font-size: 12px;
    letter-spacing: 0.04em;
    color: var(--hud-sub);
  }

  &__no {
    margin-right: 6px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    color: var(--hud-red);
  }
}

/* 次级指标数据带 */
.vitals {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  overflow: hidden;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);

  @media (min-width: 1024px) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  &__item {
    position: relative;
    padding: 16px 18px;
    text-align: center;

    &:not(:first-child)::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 0;
      width: 1px;
      height: 26px;
      background-color: var(--hud-line);
      transform: translateY(-50%);
    }
  }

  /* 窄屏是 2×2，行首不画竖线，第二行补横线 */
  @media (max-width: 1023px) {
    &__item:nth-child(odd)::before {
      display: none;
    }

    &__item:nth-child(n + 3) {
      border-top: 1px solid var(--hud-line);
    }
  }

  &__val {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 20px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
    color: var(--hud-red);
  }

  &__label {
    margin-top: 3px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.04em;
    color: var(--hud-sub);
  }
}

/* 板块面板：与 TagsView 的 tags-wall__head 同构 */
.data-panel {
  padding: 18px 20px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  font-family: var(--hud-font);

  &__head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--hud-line);
  }

  &__square {
    flex: none;
    width: 9px;
    height: 9px;
    background: var(--hud-red);
  }

  &__name {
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
    font-variant-numeric: tabular-nums;
  }

  &__tags {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    gap: 8px;
    min-height: 320px;
  }
}

.chart {
  width: 100%;
  height: 320px;
}

/* 标签：去彩色，与标签墙同款 HUD chip（编号 + 名称 + [count] + 箭头） */
.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 7px 10px;
  border: 1px solid var(--hud-line-2);
  font-size: 13px;
  line-height: 1;
  color: var(--hud-text);
  background-color: var(--hud-panel);
  transition: border-color 0.2s, color 0.2s, background-color 0.2s;

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    color: var(--hud-red);
    font-variant-numeric: tabular-nums;
  }

  &__name {
    white-space: nowrap;
    color: var(--hud-text);
  }

  &__count {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
    font-variant-numeric: tabular-nums;
  }

  &__arrow {
    color: var(--hud-sub);
    transition: color 0.2s, translate 0.25s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    color: var(--hud-white);
    background-color: rgb(230 57 70 / 6%);

    .tag-chip__name {
      color: var(--hud-white);
    }

    .tag-chip__count {
      color: var(--hud-red);
    }

    .tag-chip__arrow {
      color: var(--hud-red);
      translate: 2px -2px;
    }
  }
}

/* 归档 */
.archive-group + .archive-group {
  border-top: 1px solid var(--hud-line);
}

.archive-head {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 10px;
  padding: 11px 12px;
  font-family: var(--hud-font);
  font-size: 13px;
  text-align: left;
  color: var(--hud-text);
  transition: background-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    background-color: rgb(230 57 70 / 6%);
  }

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    color: var(--hud-red);
    font-variant-numeric: tabular-nums;
  }

  &__arrow {
    flex: none;
    font-size: 12px;
    color: var(--hud-red);
    transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);

    &.is-open {
      transform: rotate(90deg);
    }
  }

  &__label {
    font-weight: 700;
    color: var(--hud-white);
  }

  &__meta {
    margin-left: auto;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-sub);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
}

.archive-list {
  padding: 4px 0 10px 30px;
}

.archive-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 10px;
  border-left: 1px solid var(--hud-line);
  transition: background-color 0.2s ease, border-color 0.2s ease;

  &:hover {
    border-left-color: var(--hud-red);
    background-color: rgb(230 57 70 / 6%);
  }

  &__link {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 13px;
    color: var(--hud-text) !important;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: color 0.2s ease;

    &:hover {
      color: var(--hud-red) !important;
    }
  }

  &__date {
    flex: none;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-sub);
    font-variant-numeric: tabular-nums;
  }
}

.accordion-enter-active,
.accordion-leave-active {
  transition: opacity 0.25s ease, max-height 0.25s ease;
  overflow: hidden;
}
.accordion-enter-from,
.accordion-leave-to {
  opacity: 0;
  max-height: 0;
}
.accordion-enter-to,
.accordion-leave-from {
  opacity: 1;
  max-height: 1200px;
}

@media (max-width: 767px) {
  .data-panel__en {
    display: none;
  }

  .archive-head__meta {
    font-size: 10px;
  }

  .tag-chip {
    font-size: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .metric-card,
  .tag-chip,
  .tag-chip__arrow,
  .archive-head,
  .archive-head__arrow,
  .archive-item,
  .archive-item__link,
  .accordion-enter-active,
  .accordion-leave-active {
    transition: none;
  }
}
</style>
