<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import RouteProgress from './components/layout/RouteProgress.vue';
import TheHeader from './components/layout/TheHeader.vue';
import TheFooter from './components/layout/TheFooter.vue';
import FloatingBlock from './components/layout/FloatingBlock.vue';
import ThemeTransition from './components/layout/ThemeTransition.vue';
import SearchModal from './components/layout/SearchModal.vue';
import PerfHud from './components/layout/PerfHud.vue';
import PageLoader from './components/common/PageLoader.vue';
import { usePageLoader } from './composables/usePageLoader';

const router = useRouter();
const { visible, progress, status, title, start, done } = usePageLoader();

/* 首屏：挂载即点亮，路由就绪后收尾 */
start('booting system…');
onMounted(() => {
  router.isReady().then(() => done('system ready.'));
});
</script>

<template>
  <div class="app-root flex min-h-screen flex-col">
    <Transition name="loader">
      <PageLoader
        v-if="visible"
        :progress="progress"
        :status="status"
        :title="title"
      />
    </Transition>
    <RouteProgress />
    <TheHeader />

    <main class="min-h-[calc(100vh-300px)] flex-1">
      <RouterView v-slot="{ Component, route }">
        <Transition name="page" mode="out-in">
          <component :is="Component" :key="route.path" />
        </Transition>
      </RouterView>
    </main>

    <TheFooter />
    <FloatingBlock />
    <ThemeTransition />
    <SearchModal />
    <PerfHud />
  </div>
</template>

<style scoped lang="scss">
/* 全屏加载页淡出：留 60ms 让 done() 的 100% 可见再退场 */
.loader-leave-active {
  transition: opacity 0.3s ease;
}
.loader-leave-to {
  opacity: 0;
}

.page-enter-active,
.page-leave-active {
  transition: opacity 0.28s ease, transform 0.28s ease;
}
.page-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.page-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
