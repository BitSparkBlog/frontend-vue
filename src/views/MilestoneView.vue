<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, ref } from 'vue';
import { milestoneList } from '@/data';
import { dayFormat } from '@/utils/dayFormat';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import EmptyState from '@/components/common/EmptyState.vue';

const pad = (n: number) => String(n).padStart(2, '0');

/* 按时间正序：从起点到最新，作为一条成长日志 */
const items = computed(() =>
  milestoneList.map((item, index) => ({
    ...item,
    no: pad(index + 1),
    code: `MS_${pad(index + 1)}`,
    dateLabel: dayFormat(item.date, 'YYYY.MM.DD'),
  }))
);

const activeId = ref<string | null>(null);

useSection('site/milestone');
</script>

<template>
  <div class="milestone-page">
    <PageHeroHeader title="里程碑" subtitle="每一个节点，都是一次成长">
      <template #extra>
        <p class="ms-hero__count">
          <span class="ms-hero__id">// MILESTONE_LOG</span>
          [ {{ pad(items.length) }} NODES ]
        </p>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content">
        <!-- 区块标题 -->
        <div class="section-head">
          <span class="section-head__square" aria-hidden="true" />
          <h2 class="section-head__title">成长日志</h2>
          <span class="section-head__en">// TIMELINE</span>
          <span class="section-head__count">[ {{ pad(items.length) }} EVENTS ]</span>
        </div>

        <!-- 时间轴：左侧编号柱 + 右侧卡片 -->
        <EmptyState v-if="!items.length" text="暂无里程碑" hint="在后台添加成长节点后展示" />
        <ol v-else class="timeline">
          <li
            v-for="item in items"
            :key="item.id"
            class="timeline__item"
            :class="{ 'is-active': activeId === item.id }"
            v-reveal
            @mouseenter="activeId = item.id"
            @mouseleave="activeId = null"
          >
            <span class="ms-no" aria-hidden="true">{{ item.no }}</span>
            <div class="ms-card hud-frame">
              <header class="ms-card__bar">
                <span class="ms-card__no">[ {{ item.no }} ]</span>
                <span class="ms-card__code">// {{ item.code }}</span>
                <span class="ms-card__date">{{ item.dateLabel }}</span>
              </header>

              <div class="ms-card__body">
                <div class="ms-card__meta">
                  <span class="ms-card__tag">
                    <AppIcon :name="item.icon || 'flag'" :size="12" /> {{ item.tag }}
                  </span>
                  <span class="ms-card__dash" aria-hidden="true" />
                </div>

                <h3 class="ms-card__title">{{ item.title }}</h3>
                <p v-if="item.description" class="ms-card__desc">{{ item.description }}</p>
              </div>
            </div>
          </li>
        </ol>

        <!-- 尾条 -->
        <div class="ms-foot">
          <span class="ms-foot__line" aria-hidden="true" />
          <span>// END_OF_LOG · {{ pad(items.length) }} EVENTS LOADED</span>
          <span class="ms-foot__line" aria-hidden="true" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* Hero 读数 */
.ms-hero {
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

/* 区块标题 */
.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin: 1.75rem 0 1.5rem;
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

/* 时间轴：左侧编号列 + 竖线，右侧卡片 */
.timeline {
  position: relative;
  margin: 0;
  padding: 0 0 0 68px;
  list-style: none;

  /* 竖线：从首节点贯穿到尾节点 */
  &::before {
    content: '';
    position: absolute;
    top: 10px;
    bottom: 10px;
    left: 33px;
    width: 1px;
    background: var(--hud-line);
  }

  &__item {
    position: relative;
    padding-bottom: 18px;

    /* 节点方点：压在竖线上 */
    &::before {
      content: '';
      position: absolute;
      z-index: 1;
      top: 14px;
      left: -41px;
      width: 9px;
      height: 9px;
      border: 1px solid var(--hud-red);
      background: var(--hud-panel);
      transition: background-color 0.2s ease;
    }

    &.is-active::before {
      background: var(--hud-red);
    }
  }
}

/* 节点旁编号（终端读数） */
.ms-no {
  position: absolute;
  top: 10px;
  left: -68px;
  width: 22px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  line-height: 1.5;
  text-align: right;
  color: var(--hud-sub);
}

/* 里程碑卡：HUD 面板，去光晕/阴影/位移/彩色 */
.ms-card {
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  color: var(--hud-text);
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &__bar {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 14px;
    border-bottom: 1px solid var(--hud-line);
    font-family: 'SFMono-Regular', Consolas, monospace;
  }

  &__no {
    font-size: 11px;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__code,
  &__date {
    font-size: 10px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }

  &__date {
    margin-left: auto;
  }

  &__body {
    padding: 16px 18px 18px;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  &__tag {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 8px;
    border: 1px solid var(--hud-line-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.06em;
    color: var(--hud-red);
  }

  &__dash {
    flex: 1;
    height: 1px;
    background: var(--hud-line);
  }

  &__title {
    margin: 12px 0 0;
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: var(--hud-white);
  }

  &__desc {
    margin: 8px 0 0;
    font-size: 13px;
    line-height: 1.75;
    color: var(--hud-sub);
  }
}

.timeline__item.is-active .ms-card {
  border-color: var(--hud-red);
  background-color: rgb(230 57 70 / 4%);
}

/* 尾条 */
.ms-foot {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 6px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--hud-sub);

  &__line {
    flex: 1;
    height: 1px;
    background: var(--hud-line);
  }
}

@media (max-width: 767px) {
  .timeline {
    padding-left: 52px;

    &::before {
      left: 21px;
    }

    &__item {
      &::before {
        left: -37px;
      }
    }
  }

  .ms-no {
    left: -52px;
    width: 18px;
    font-size: 9px;
  }

  .ms-card {
    &__body {
      padding: 14px;
    }

    &__title {
      font-size: 15px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .timeline__item::before,
  .ms-card {
    transition: none;
  }
}
</style>
