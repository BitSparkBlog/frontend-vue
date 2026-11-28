<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

/**
 * RouteProgress —— 顶部 2px 主色进度条（替代 NProgress）
 */
const router = useRouter();
const progress = ref(0);
const active = ref(false);
let timer: ReturnType<typeof setInterval> | null = null;
let doneTimer: ReturnType<typeof setTimeout> | null = null;

function start() {
  if (doneTimer) clearTimeout(doneTimer);
  active.value = true;
  progress.value = 8;
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    // 越来越慢地逼近 90%
    progress.value = Math.min(90, progress.value + Math.max(0.5, (90 - progress.value) * 0.12));
  }, 120);
}

function done() {
  if (timer) clearInterval(timer);
  progress.value = 100;
  doneTimer = setTimeout(() => {
    active.value = false;
    progress.value = 0;
  }, 260);
}

const removeBefore = router.beforeEach((_to, _from, next) => {
  start();
  next();
});
const removeAfter = router.afterEach(() => done());
const removeError = router.onError(() => done());

onMounted(() => {
  /* 钩子已在 setup 中注册 */
});

onBeforeUnmount(() => {
  removeBefore();
  removeAfter();
  removeError();
  if (timer) clearInterval(timer);
  if (doneTimer) clearTimeout(doneTimer);
});
</script>

<template>
  <div
    class="pointer-events-none fixed left-0 top-0 z-[9998] h-[2px] transition-opacity duration-300"
    :style="{ width: `${progress}%`, opacity: active ? 1 : 0 }"
  >
    <div class="h-full w-full bg-primary shadow-[0_0_8px_#e63946]" />
  </div>
</template>
