<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { applyDocumentTitle, loadSection, sectionTitle, siteData } from '@/stores/siteState';
import { useConfigStore } from '@/stores/config';
import RouteProgress from './components/layout/RouteProgress.vue';
import TheHeader from './components/layout/TheHeader.vue';
import TheFooter from './components/layout/TheFooter.vue';
import FloatingBlock from './components/layout/FloatingBlock.vue';
import ThemeTransition from './components/layout/ThemeTransition.vue';
import SearchModal from './components/layout/SearchModal.vue';
import VisitorGate from './components/layout/VisitorGate.vue';
import PerfHud from './components/layout/PerfHud.vue';
import PageLoader from './components/common/PageLoader.vue';
import { usePageLoader } from './composables/usePageLoader';
import { useVisitor } from './composables/useVisitor';

const route = useRoute();
const config = useConfigStore();
/** 后端「显示设置」作为首次访问默认值；用户本地已切换偏好保持优先 */
watch(
  () => siteData.theme,
  (theme) => config.applyServerDefaults(theme),
  { immediate: true, deep: true }
);
/** superadmin 是独立全屏后台，绕过前台 header/footer/悬浮件 */
const standalone = computed(() => Boolean(route.meta.standalone));
const { visible, progress, status, title, start, settle } = usePageLoader();
/** 前台访客身份：进入前台仅静默恢复已有身份，弹窗留给评论/留言提交时按需触发 */
const visitor = useVisitor();
watch(
  standalone,
  (isStandalone) => {
    if (!isStandalone) void visitor.load();
  },
  { immediate: true }
);

/* 站点标识由网站设置驱动：favicon / 标题 / SEO 描述与关键词实时同步 */
watch(
  () => siteData.webConfig.favicon,
  (url) => {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = url || '/favicon.ico';
  },
  { immediate: true }
);

function upsertMeta(name: string, content: string) {
  let meta = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = name;
    document.head.appendChild(meta);
  }
  meta.content = content;
}

/** 文章详情页用详情接口的文章自己的 SEO，无需加载全量文章列表 */
const currentArticle = computed(() => {
  if (route.name !== 'article') return null;
  const id = String(route.params.id ?? '');
  const article = siteData.articleDetail;
  return article && String(article.id) === id ? article : null;
});

watch(
  () => [
    siteData.webConfig.seoDescription,
    siteData.webConfig.keywords,
    siteData.webConfig.title,
    siteData.webConfig.subtitle,
    sectionTitle(route),
    currentArticle.value?.seoDescription,
    currentArticle.value?.keywords,
    currentArticle.value?.abstract,
  ],
  () => {
    const article = currentArticle.value;
    upsertMeta(
      'description',
      article ? article.seoDescription || article.abstract || '' : siteData.webConfig.seoDescription || ''
    );
    upsertMeta('keywords', article ? article.keywords || siteData.webConfig.keywords || '' : siteData.webConfig.keywords || '');
    applyDocumentTitle(route);
  },
  { immediate: true }
);

/* 首屏：挂载即点亮；站点级数据与页面数据一起纳入事务，由页面挂载后统一收尾 */
start('booting system…');
onMounted(() => {
  // 站点级数据按字段单独请求，不再等待公共壳层聚合接口
  void Promise.allSettled([
    loadSection('site', 'webConfig'),
    loadSection('site', 'profile'),
    loadSection('site', 'theme'),
  ]);
});

/** 页面组件挂载完成：等待本页登记的请求全部返回后再关闭加载页 */
function onPageMounted() {
  void settle('system ready.');
}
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
    <TheHeader v-if="!standalone" />

    <main :class="standalone ? 'flex-1' : 'min-h-[calc(100vh-300px)] flex-1'">
      <RouterView v-slot="{ Component, route: current }">
        <Transition name="page" mode="out-in">
          <component :is="Component" :key="current.path" @vue:mounted="onPageMounted" />
        </Transition>
      </RouterView>
    </main>

    <template v-if="!standalone">
      <TheFooter />
      <FloatingBlock />
      <SearchModal />
      <PerfHud />
      <VisitorGate />
    </template>
    <ThemeTransition />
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

/* 后台是全屏定高布局，进场位移会撑出滚动条，仅保留淡入 */
:deep(.admin-shell.page-enter-from),
:deep(.admin-shell.page-leave-to) {
  transform: none;
}
</style>
