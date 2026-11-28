<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { milestoneList } from '@/mock';
import { dayFormat } from '@/utils/dayFormat';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import FaIcon from '@/components/common/FaIcon.vue';

/* 布局常量 */
const SIDE_PAD = 320;
const CARD_SP = 420;
const CARD_W = 300;
const WAVE_AMP = 60;
const WAVE_PERIOD = 1120;
const CARD_H = 250;
const TRACK_H = 620;

const scrollRef = ref<HTMLElement | null>(null);

const totalWidth = computed(() => SIDE_PAD * 2 + CARD_SP * (milestoneList.length - 1));

/** 卡片水平位置 */
function cardX(index: number) {
  return SIDE_PAD + index * CARD_SP;
}
/** 卡片垂直位置（正弦波浪） */
function cardY(index: number) {
  const wave = Math.sin((cardX(index) / WAVE_PERIOD) * Math.PI * 2);
  return TRACK_H / 2 - CARD_H / 2 + wave * WAVE_AMP;
}

/** 连接线与波光路径 */
const wavePath = computed(() => {
  const points: string[] = [];
  const startX = SIDE_PAD - 200;
  const endX = SIDE_PAD + CARD_SP * (milestoneList.length - 1) + CARD_W + 200;
  for (let x = startX; x <= endX; x += 12) {
    const wave = Math.sin((x / WAVE_PERIOD) * Math.PI * 2);
    const y = TRACK_H / 2 + wave * WAVE_AMP;
    points.push(`${x === startX ? 'M' : 'L'}${x},${y}`);
  }
  return points.join(' ');
});

/* ---------------- 拖拽 & 滚轮 ---------------- */
const dragging = ref(false);
let startX = 0;
let startScroll = 0;

function onPointerDown(e: MouseEvent) {
  dragging.value = true;
  startX = e.clientX;
  startScroll = scrollRef.value?.scrollLeft ?? 0;
  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('mouseup', onPointerUp);
}
function onPointerMove(e: MouseEvent) {
  if (!dragging.value || !scrollRef.value) return;
  scrollRef.value.scrollLeft = startScroll - (e.clientX - startX);
}
function onPointerUp() {
  dragging.value = false;
  window.removeEventListener('mousemove', onPointerMove);
  window.removeEventListener('mouseup', onPointerUp);
}

function onWheel(e: WheelEvent) {
  if (!scrollRef.value) return;
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
    scrollRef.value.scrollLeft += e.deltaY;
  }
}

onMounted(() => {
  scrollRef.value?.addEventListener('wheel', onWheel, { passive: true });
});
onBeforeUnmount(() => {
  scrollRef.value?.removeEventListener('wheel', onWheel);
  window.removeEventListener('mousemove', onPointerMove);
  window.removeEventListener('mouseup', onPointerUp);
});

const activeId = ref<number | null>(null);
</script>

<template>
  <div class="milestone-page">
    <PageHeroHeader title="里程碑" subtitle="每一个节点，都是一次成长" />

    <div class="scope">
      <!-- 横向拖拽区域 -->
      <div
        ref="scrollRef"
        class="track"
        :class="{ 'track--dragging': dragging }"
        @mousedown="onPointerDown"
      >
        <div class="track__inner" :style="{ width: `${totalWidth}px`, height: `${TRACK_H}px` }">
          <!-- 光带 -->
          <div class="aurora" />

          <!-- 波光 SVG -->
          <svg class="wave" :width="totalWidth" :height="TRACK_H">
            <defs>
              <linearGradient id="msWave" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" :style="{ stopColor: 'var(--hud-red)' }" />
                <stop offset="50%" stop-color="#c8a2ff" />
                <stop offset="100%" :style="{ stopColor: 'var(--hud-red)' }" />
              </linearGradient>
              <filter id="msGlow">
                <feGaussianBlur stdDeviation="6" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path :d="wavePath" fill="none" stroke="url(#msWave)" stroke-width="2" opacity="0.28" filter="url(#msGlow)" />
            <path :d="wavePath" fill="none" stroke="url(#msWave)" stroke-width="1" stroke-dasharray="6 8" opacity="0.55" />
          </svg>

          <!-- 节点 -->
          <div
            v-for="(item, index) in milestoneList"
            :key="item.id"
            class="node"
            :style="{ left: `${cardX(index)}px`, top: `${cardY(index)}px`, width: `${CARD_W}px` }"
            @mouseenter="activeId = item.id"
            @mouseleave="activeId = null"
          >
            <!-- 连接点 -->
            <span class="node__conn" :style="{ backgroundColor: item.color }" />
            <span class="node__pulse" :style="{ borderColor: item.color }" />

            <!-- 卡片 -->
            <div class="node__card" :class="{ 'node__card--active': activeId === item.id }">
              <span class="node__tag" :style="{ backgroundColor: `${item.color}22`, color: item.color }">
                <FaIcon :name="item.icon || 'flag'" size="11px" /> {{ item.tag }}
              </span>
              <p class="node__date">{{ dayFormat(item.date, 'YYYY.MM.DD') }}</p>
              <p class="node__title">{{ item.title }}</p>
              <p class="node__desc">{{ item.description }}</p>
              <span class="node__index">{{ String(index + 1).padStart(2, '0') }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 操作提示 -->
      <div class="hint">
        <FaIcon name="arrows-left-right" /> 按住拖拽 / 滚动滚轮 横向浏览时间轴
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.milestone-page {
  min-height: 100vh;
  background:
    radial-gradient(ellipse 60% 60% at 50% 0%, rgb(230 57 70 / 16%), transparent 62%),
    linear-gradient(180deg, #10141a 0%, #171d26 100%);

  .dark & {
    background:
      radial-gradient(ellipse 60% 60% at 50% 0%, rgb(230 57 70 / 18%), transparent 62%),
      linear-gradient(180deg, #0d1117 0%, #151b24 100%);
  }
}

.scope {
  position: relative;
  overflow: hidden;
}

.track {
  position: relative;
  overflow-x: auto;
  overflow-y: hidden;
  cursor: grab;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    height: 0;
  }

  &--dragging {
    cursor: grabbing;
  }

  &__inner {
    position: relative;
  }
}

.aurora {
  position: absolute;
  left: 0;
  right: 0;
  top: 20%;
  height: 60%;
  background: linear-gradient(90deg, transparent, rgb(230 57 70 / 12%), rgb(200 162 255 / 12%), transparent);
  filter: blur(40px);
  animation: auroraShift 8s ease-in-out infinite;
}

@keyframes auroraShift {
  0%,
  100% {
    opacity: 0.6;
    transform: translateX(-3%);
  }
  50% {
    opacity: 1;
    transform: translateX(3%);
  }
}

.wave {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
}

.node {
  position: absolute;
  transition: transform 0.3s;

  &__conn {
    position: absolute;
    left: 50%;
    top: -7px;
    width: 14px;
    height: 14px;
    margin-left: -7px;
    border-radius: 0;
    box-shadow: 0 0 0 5px rgb(255 255 255 / 6%), 0 0 18px currentColor;
    z-index: 3;
  }

  &__pulse {
    position: absolute;
    left: 50%;
    top: -7px;
    width: 14px;
    height: 14px;
    margin-left: -7px;
    border-radius: 0;
    border: 2px solid;
    animation: msPulse 2.6s ease-out infinite;
    z-index: 2;
  }

  &__card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    height: 250px;
    padding: 20px;
    border-radius: 0;
    border: 1px solid rgb(255 255 255 / 12%);
    background: rgb(255 255 255 / 6%);
    backdrop-filter: blur(12px);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 12%),
      0 18px 40px -22px rgb(0 0 0 / 80%);
    transition: all 0.35s cubic-bezier(0.22, 1, 0.36, 1);
    overflow: hidden;

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      background-image: radial-gradient(rgb(255 255 255 / 22%) 0.6px, transparent 0.6px);
      background-size: 12px 12px;
      opacity: 0.35;
      pointer-events: none;
    }

    &--active {
      transform: translateY(-10px) scale(1.03);
      border-color: rgb(230 57 70 / 60%);
      box-shadow:
        inset 0 1px 0 rgb(255 255 255 / 16%),
        0 26px 50px -22px rgb(230 57 70 / 70%);
    }
  }

  &__tag {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    align-self: flex-start;
    padding: 4px 11px;
    border-radius: 0;
    font-size: 11px;
    font-weight: 600;
  }

  &__date {
    font-size: 12px;
    letter-spacing: 1px;
    color: rgb(255 255 255 / 55%);
    font-family: 'DM Mono', Consolas, monospace;
  }

  &__title {
    font-size: 17px;
    font-weight: 700;
    line-height: 1.45;
    color: #fff;
  }

  &__desc {
    font-size: 12.5px;
    line-height: 1.75;
    color: rgb(255 255 255 / 68%);

    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__index {
    position: absolute;
    right: 14px;
    bottom: 6px;
    font-size: 40px;
    font-weight: 800;
    line-height: 1;
    color: rgb(255 255 255 / 7%);
    font-family: 'Playfair Display', Georgia, serif;
  }
}

@keyframes msPulse {
  from {
    transform: scale(0.7);
    opacity: 0.9;
  }
  to {
    transform: scale(2.2);
    opacity: 0;
  }
}

.hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 22px 0 40px;
  font-size: 12.5px;
  color: rgb(255 255 255 / 45%);
}
</style>
