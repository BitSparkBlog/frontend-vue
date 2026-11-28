<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import * as echarts from 'echarts/core';
import { PieChart } from 'echarts/charts';
import { TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { statis, cateList, tagList, tagColors, cateChartColors, getArchive, SITE_START_DATE, articleList } from '@/mock';
import { getRunTime } from '@/utils/dayFormat';
import Slide from '@/components/home/Slide.vue';
import FaIcon from '@/components/common/FaIcon.vue';

echarts.use([PieChart, TooltipComponent, LegendComponent, CanvasRenderer]);

const heroImage = 'https://picsum.photos/seed/data-hero/1920/1080';

/* ---------------- 指标卡 ---------------- */
const metrics = computed(() => [
  { label: '文章总数', value: statis.articleCount, icon: 'file-lines', color: 'var(--hud-red)', suffix: '篇' },
  { label: '评论总数', value: statis.commentCount, icon: 'comments', color: '#33a474', suffix: '条' },
  { label: '分类总数', value: statis.cateCount, icon: 'folder-tree', color: '#e4ae3a', suffix: '个' },
  { label: '友链总数', value: statis.friendCount, icon: 'link', color: '#88619a', suffix: '个' },
]);

const runtime = getRunTime(SITE_START_DATE);

/* ---------------- 饼图 ---------------- */
const chartRef = ref<HTMLElement | null>(null);
let chart: echarts.ECharts | null = null;

const cateStats = computed(() =>
  cateList
    .map((c) => ({ name: c.name, value: c.articleCount ?? 0 }))
    .sort((a, b) => b.value - a.value)
);

function initChart() {
  if (!chartRef.value) return;
  chart = echarts.init(chartRef.value);
  chart.setOption({
    color: cateChartColors,
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} 篇 ({d}%)',
    },
    legend: {
      bottom: 0,
      icon: 'circle',
      textStyle: { color: '#667085', fontSize: 12 },
    },
    series: [
      {
        name: '分类文章数',
        type: 'pie',
        radius: ['40%', '75%'],
        center: ['50%', '44%'],
        avoidLabelOverlap: true,
        itemStyle: { borderRadius: 8, borderColor: 'transparent', borderWidth: 2 },
        label: { show: false },
        emphasis: {
          label: { show: true, fontSize: 16, fontWeight: 'bold', formatter: '{b}\n{c} 篇' },
          scale: true,
          scaleSize: 8,
        },
        labelLine: { show: false },
        data: cateStats.value,
      },
    ],
  });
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
});

/* ---------------- 标签统计 ---------------- */
const tagStats = computed(() => tagList.slice(0, 20));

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
  { value: runtime.totalDays, label: '已运行天数' },
  { value: `${Math.round(totalWords.value / 1000)}k`, label: '累计字数' },
  { value: tagList.length, label: '标签数量' },
  { value: archive.value.length, label: '归档月份' },
]);
</script>

<template>
  <div>
    <Slide
      :image="heroImage"
      :is-ripple="false"
      title="数据统计"
      subtitle="博客运营数据一览"
    />

    <div class="container-page">
      <div class="page-content page-content--flush page-content--wide relative z-10 -mt-8">
        <!-- 指标卡 -->
        <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div
            v-for="(item, i) in metrics"
            :key="item.label"
            v-reveal="{ delay: i * 80 }"
            class="metric-card"
          >
            <span class="metric-card__icon" :style="{ backgroundColor: `${item.color}1a`, color: item.color }">
              <FaIcon :name="item.icon" />
            </span>
            <div>
              <p class="text-2xl font-bold text-[var(--hud-white)]">
                {{ item.value }}
                <span class="text-xs font-normal text-[var(--hud-sub)]">{{ item.suffix }}</span>
              </p>
              <p class="mt-0.5 text-xs text-[var(--hud-sub)]">{{ item.label }}</p>
            </div>
          </div>
        </div>

        <!-- 运行信息：次级指标收成一条带分隔线的数据带，不再重复使用卡片 -->
        <div class="vitals mt-5">
          <div v-for="v in vitals" :key="v.label" class="vitals__item">
            <p class="vitals__val">{{ v.value }}</p>
            <p class="vitals__label">{{ v.label }}</p>
          </div>
        </div>

        <!-- 分类统计 + 标签统计 -->
        <div class="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section class="data-panel">
            <h3 class="data-panel__title">
              <FaIcon name="chart-pie" class="text-[var(--hud-red)]" /> 分类文章分布
            </h3>
            <div ref="chartRef" class="h-[320px] w-full" />
          </section>

          <section class="data-panel">
            <h3 class="data-panel__title">
              <FaIcon name="tags" class="text-[var(--hud-red)]" /> 标签文章数
            </h3>
            <div class="flex flex-wrap gap-2">
              <RouterLink
                v-for="(tag, index) in tagStats"
                :key="tag.id"
                :to="`/tag/${tag.id}`"
                class="tag-chip"
                :style="{ '--c': tag.color || tagColors[index % tagColors.length] }"
              >
                {{ tag.name }}
                <span class="tag-chip__count">{{ tag.articleCount }}</span>
              </RouterLink>
            </div>
          </section>
        </div>

        <!-- 归档 -->
        <section class="data-panel mt-6">
          <h3 class="data-panel__title">
            <FaIcon name="box-archive" class="text-[var(--hud-red)]" /> 文章归档
          </h3>

          <div class="flex flex-col gap-2">
            <div v-for="group in archive" :key="group.label" class="archive-group">
              <button class="archive-head" @click="toggle(group.label)">
                <FaIcon name="angle-right" class="archive-head__arrow" :class="{ 'rotate-90': openKeys.includes(group.label) }" />
                <span class="font-medium text-[var(--hud-white)]">{{ group.label }}</span>
                <span class="ml-2 text-xs text-[var(--hud-sub)]">{{ group.articles.length }} 篇</span>
                <span class="ml-auto text-xs text-[var(--hud-sub)]">{{ (group.words / 1000).toFixed(1) }}k 字</span>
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
.metric-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
  border-radius: 0;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  box-shadow: var(--shadow-panel);
  transition: transform 0.3s;

  &:hover {
    transform: translateY(-4px);
  }

  .dark & {
    border-color: var(--hud-line);
    background-color: var(--hud-panel);
  }

  &__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    border-radius: 0;
    font-size: 19px;
  }
}

/*
 * 次级指标带。
 * 原来是 4 张虚线边框 + 淡蓝色底的卡片，紧跟在 4 张实心指标卡下面，
 * 两层卡片视觉重量几乎一样，页面读起来像「8 个同级数字」。
 * 改成一条整体容器 + 细分隔线，层级立刻退到第二层。
 */
.vitals {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  overflow: hidden;
  border: 1px solid var(--hud-line);
  border-radius: 0;
  background-color: var(--hud-panel);

  @media (min-width: 1024px) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .dark & {
    border-color: var(--hud-line);
    background-color: var(--hud-panel);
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
    font-size: 20px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
    color: var(--hud-red);
  }

  &__label {
    margin-top: 3px;
    font-size: 12px;
    color: var(--hud-sub);
  }
}

.data-panel {
  padding: 20px;
  border-radius: 0;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);

  .dark & {
    border-color: var(--hud-line);
    background-color: var(--hud-panel);
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--hud-line);
    font-size: 15px;
    font-weight: 700;
    color: var(--hud-white);
  }
}

.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  border-radius: 0;
  font-size: 13px;
  color: var(--c);
  border: 1px solid color-mix(in srgb, var(--c) 40%, transparent);
  background-color: color-mix(in srgb, var(--c) 9%, transparent);
  transition: all 0.25s;

  &:hover {
    color: #fff;
    background-color: var(--c);
    border-color: var(--c);
    transform: translateY(-3px);
  }

  &__count {
    padding: 0 6px;
    border-radius: 0;
    font-size: 11px;
    background-color: color-mix(in srgb, var(--c) 18%, transparent);
  }
}

.archive-head {
  display: flex;
  width: 100%;
  align-items: center;
  padding: 10px 12px;
  border-radius: 0;
  font-size: 14px;
  background-color: rgb(230 57 70 / 5%);
  transition: background-color 0.2s;

  &:hover {
    background-color: rgb(230 57 70 / 10%);
  }

  &__arrow {
    margin-right: 8px;
    font-size: 12px;
    color: var(--hud-red);
    transition: transform 0.25s;
  }
}

.archive-list {
  padding: 6px 0 6px 28px;
}

.archive-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 10px;
  border-radius: 0;
  transition: background-color 0.2s;

  &:hover {
    background-color: rgb(230 57 70 / 7%);
  }

  &__link {
    flex: 1;
    font-size: 13.5px;
    color: #4b5563;
    transition: color 0.2s;

    display: -webkit-box;
    -webkit-line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;

    &:hover {
      color: var(--hud-red);
    }

    .dark & {
      color: #cbd5e1;
    }
  }

  &__date {
    flex-shrink: 0;
    font-size: 12px;
    color: var(--hud-sub);
  }
}

.accordion-enter-active,
.accordion-leave-active {
  transition: all 0.28s ease;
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
  max-height: 600px;
}
</style>
