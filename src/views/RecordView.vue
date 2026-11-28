<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { recordList, webConfig } from '@/mock';
import { getRelativeTimeLabel, dayFormat } from '@/utils/dayFormat';
import FaIcon from '@/components/common/FaIcon.vue';
import DotsLoader from '@/components/common/DotsLoader.vue';

/** 无限滚动 */
const BATCH = 4;
const loaded = ref(BATCH);
const list = computed(() => recordList.slice(0, loaded.value));
const hasMore = computed(() => loaded.value < recordList.length);
const sentinel = ref<HTMLElement | null>(null);
let observer: IntersectionObserver | null = null;

function loadMore() {
  loaded.value = Math.min(loaded.value + BATCH, recordList.length);
}

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && hasMore.value) loadMore();
    },
    { rootMargin: '480px' }
  );
  if (sentinel.value) observer.observe(sentinel.value);
});
onBeforeUnmount(() => observer?.disconnect());

/* ---------------- 卡片交互 ---------------- */
const likedIds = ref<number[]>(JSON.parse(localStorage.getItem('record_likes') || '[]'));
const commentOpen = ref<number[]>([]);
const particles = ref<{ id: number; x: number; y: number; color: string }[]>([]);
let particleId = 0;
let clickTimer: ReturnType<typeof setTimeout> | null = null;

function isLiked(id: number) {
  return likedIds.value.includes(id);
}

function toggleLike(id: number, e: MouseEvent) {
  if (isLiked(id)) {
    likedIds.value = likedIds.value.filter((i) => i !== id);
  } else {
    likedIds.value = [...likedIds.value, id];
    spawn(e);
  }
  localStorage.setItem('record_likes', JSON.stringify(likedIds.value));
}

function spawn(e: MouseEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
  const colors = ['#f25e62', 'var(--hud-red)', '#f59e0b', '#33a474'];
  for (let i = 0; i < 7; i++) {
    const id = ++particleId;
    particles.value.push({
      id,
      x: e.clientX - rect.left + (Math.random() - 0.5) * 60,
      y: e.clientY - rect.top + (Math.random() - 0.5) * 24,
      color: colors[i % colors.length],
    });
    setTimeout(() => (particles.value = particles.value.filter((p) => p.id !== id)), 750);
  }
}

/** 双击点赞 */
function onDoubleClick(id: number, e: MouseEvent) {
  if (!isLiked(id)) toggleLike(id, e);
}

/** 单击折叠评论 */
function onCardClick(id: number) {
  if (clickTimer) return;
  clickTimer = setTimeout(() => {
    clickTimer = null;
    toggleComment(id);
  }, 220);
}

function toggleComment(id: number) {
  if (commentOpen.value.includes(id)) commentOpen.value = commentOpen.value.filter((i) => i !== id);
  else commentOpen.value.push(id);
}

/** 图片布局：1/2/3/4/9 图 */
function imageGridClass(count: number) {
  if (count === 1) return 'grid-cols-1 max-w-[420px]';
  if (count === 2) return 'grid-cols-2 max-w-[440px]';
  if (count === 3) return 'grid-cols-3 max-w-[520px]';
  if (count === 4) return 'grid-cols-2 max-w-[400px]';
  return 'grid-cols-3 max-w-[520px]';
}
</script>

<template>
  <div class="relative min-h-screen">
    <!-- 顶部径向渐变 -->
    <div class="record-hero" />

    <div class="container-page relative z-10">
      <div class="mx-auto max-w-3xl pb-16 pt-[120px]">
        <!-- 标题 -->
        <header class="mb-10 text-center">
          <h1 class="text-3xl font-bold text-white custom_text_shadow md:text-4xl">闪念</h1>
          <p class="mt-2 text-sm text-white/80">记录那些一闪而过的想法与瞬间</p>
        </header>

        <!-- 时间轴 -->
        <div class="relative">
          <!-- 竖线 -->
          <span class="absolute left-[46px] top-2 hidden h-[calc(100%-20px)] w-[1px] bg-[var(--hud-line)] md:block" />

          <div class="flex flex-col gap-8">
            <article
              v-for="record in list"
              :key="record.id"
              class="record-card md:grid md:grid-cols-[112px_1fr] md:gap-4"
            >
              <!-- 时间列 -->
              <div class="hidden flex-col items-end pt-3 md:flex">
                <span class="text-xs font-semibold text-[var(--hud-red)]">{{ dayFormat(record.createTime, 'MM-DD') }}</span>
                <span class="mt-1 text-[11px] text-[var(--hud-sub)]">{{ dayFormat(record.createTime, 'YYYY') }}</span>
                <span class="mt-1 text-[11px] text-[var(--hud-sub)]">{{ dayFormat(record.createTime, 'HH:mm') }}</span>
              </div>

              <!-- 卡片 -->
              <div
                class="record-body relative border border-[var(--hud-line)] bg-[var(--hud-panel)] p-5 transition-all  "
                @dblclick="onDoubleClick(record.id, $event)"
                @click.self="onCardClick(record.id)"
              >
                <!-- 时间轴圆点 -->
                <span class="absolute -left-[26px] top-6 hidden h-3 w-3 border-2 border-[var(--hud-red)] bg-[var(--hud-panel)] md:block " />

                <!-- 头部 -->
                <div class="mb-3 flex items-center gap-3">
                  <img :src="webConfig.avatar" alt="" class="h-10 w-10 object-cover" />
                  <div class="flex-1">
                    <p class="text-sm font-semibold text-[var(--hud-white)]">{{ webConfig.name }}</p>
                    <p class="text-[11px] text-[var(--hud-sub)]">
                      {{ getRelativeTimeLabel(record.createTime) }}
                      <span v-if="record.location" class="ml-2"><FaIcon name="location-dot" /> {{ record.location }}</span>
                    </p>
                  </div>
                  <span class="mood-sticker">{{ record.mood }}</span>
                </div>

                <!-- 内容 -->
                <p class="whitespace-pre-wrap text-[14.5px] leading-relaxed text-[var(--hud-text)]">
                  {{ record.content }}
                </p>

                <!-- 图片 -->
                <div
                  v-if="record.images?.length"
                  class="mt-3 grid gap-2"
                  :class="imageGridClass(record.images.length)"
                >
                  <div
                    v-for="(img, i) in record.images"
                    :key="i"
                    class="overflow-hidden"
                    :class="record.images.length === 1 ? 'aspect-video' : 'aspect-square'"
                  >
                    <img :src="img" alt="" loading="lazy" class="h-full w-full object-cover" />
                  </div>
                </div>

                <!-- 操作 -->
                <div class="mt-4 flex items-center gap-5 border-t border-[var(--hud-line)] pt-3 text-xs text-[var(--hud-sub)] ">
                  <button
                    class="like-btn"
                    :class="{ 'like-btn--active': isLiked(record.id) }"
                    @click.stop="toggleLike(record.id, $event)"
                  >
                    <FaIcon :name="isLiked(record.id) ? 'heart' : 'heart'" :type="isLiked(record.id) ? 'solid' : 'regular'" />
                    {{ (record.likeCount ?? 0) + (isLiked(record.id) ? 1 : 0) }}
                    <span
                      v-for="p in particles"
                      :key="p.id"
                      class="record-particle"
                      :style="{ left: `${p.x}px`, top: `${p.y}px`, backgroundColor: p.color }"
                    />
                  </button>

                  <button class="hover:text-[var(--hud-red)]" @click="toggleComment(record.id)">
                    <FaIcon name="comment-dots" /> {{ record.comments?.length ?? 0 }}
                  </button>

                  <span class="ml-auto">双击卡片点赞 ❤️</span>
                </div>

                <!-- 评论区 -->
                <Transition name="expand">
                  <div v-if="commentOpen.includes(record.id)" class="mt-4 flex flex-col gap-3 border-t border-dashed border-[var(--hud-line)] pt-4 ">
                    <div v-for="c in record.comments" :key="c.id" class="flex gap-2.5">
                      <img :src="c.avatar" alt="" class="h-7 w-7 shrink-0 object-cover" />
                      <div class="min-w-0 flex-1 border border-[#dcdce1] bg-white  dark:bg-[var(--hud-panel)] px-3 py-2">
                        <p class="flex items-center gap-2 text-[11px] text-[var(--hud-sub)]">
                          <span class="font-medium text-[var(--hud-text)]">{{ c.nickname }}</span>
                          <span>{{ getRelativeTimeLabel(c.createTime) }}</span>
                        </p>
                        <p class="mt-0.5 text-[13px] text-[var(--hud-text)]">{{ c.content }}</p>
                      </div>
                    </div>
                    <p v-if="!record.comments?.length" class="py-2 text-center text-xs text-[var(--hud-sub)]">
                      还没有评论
                    </p>
                  </div>
                </Transition>
              </div>
            </article>
          </div>

          <!-- 哨兵 -->
          <div ref="sentinel" class="h-16" />
          <p v-if="!hasMore" class="py-6 text-center text-xs text-[var(--hud-sub)]">— 已经到底啦 —</p>
          <div v-else class="flex justify-center py-5">
            <DotsLoader text="加载中…" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.record-hero {
  position: absolute;
  inset: 0 0 auto 0;
  height: 520px;
  background:
    radial-gradient(ellipse 70% 100% at 50% 0%, rgb(230 57 70 / 55%) 0%, rgb(35 41 49 / 0%) 70%),
    linear-gradient(180deg, #232931 0%, #232931 40%, transparent 100%);
  pointer-events: none;
}

.record-body {
  &:hover {
    box-shadow: 0 14px 32px -18px rgb(0 0 0 / 40%);
  }
}

.mood-sticker {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 0;
  font-size: 17px;
  background-color: rgb(230 57 70 / 12%);
}

.like-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: color 0.25s;

  &:hover {
    color: #f25e62;
  }

  &--active {
    color: #f25e62;
  }
}

.record-particle {
  position: absolute;
  width: 6px;
  height: 6px;
  border-radius: 0;
  pointer-events: none;
  animation: recordParticle 0.75s ease-out forwards;
}

@keyframes recordParticle {
  to {
    transform: translateY(-40px) scale(0.2);
    opacity: 0;
  }
}

.expand-enter-active,
.expand-leave-active {
  transition: all 0.28s ease;
  overflow: hidden;
}
.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
}
.expand-enter-to,
.expand-leave-from {
  max-height: 500px;
}
</style>
