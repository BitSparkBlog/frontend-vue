<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

/**
 * ReadingProgress —— 顶部阅读进度条
 * HUD 硬边：贴在最顶部（top:0）、2px 高、纯主题红无发光
 */
const progress = ref(0);

function update() {
  const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
  const total = scrollHeight - clientHeight;
  progress.value = total > 0 ? Math.min(100, Math.max(0, (scrollTop / total) * 100)) : 0;
}

onMounted(() => {
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', update);
  window.removeEventListener('resize', update);
});
</script>

<template>
  <div
    class="reading-progress"
    role="progressbar"
    aria-label="文章阅读进度"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="Math.round(progress)"
  >
    <div class="reading-progress__bar" :style="{ width: `${progress}%` }" />
  </div>
</template>

<style scoped lang="scss">
.reading-progress {
  position: fixed;
  inset-inline: 0;
  top: 0;
  z-index: 60;
  height: 2px;
  background-color: transparent;
  pointer-events: none;

  &__bar {
    height: 100%;
    background-color: var(--hud-red);
  }
}
</style>
