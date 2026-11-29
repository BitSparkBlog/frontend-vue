<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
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

const config = useConfigStore();
/** Hero 背景按主题切换：深色用 hero_black.jpg，浅色用 hero_white.jpg */
const heroImage = computed(() => (config.isDark ? heroDark : heroLight));

/** 首页铺底背景图：后台「网站设置」按浅色 / 深色分别配置，未设置时不渲染 */
const homeBackground = computed(() =>
  config.isDark ? siteData.webConfig.homeBgDark ?? '' : siteData.webConfig.homeBgLight ?? ''
);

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

/** 数据读数条：方括号终端读数，收尾用 */
const readouts = computed(() => [
  { label: '文章', value: statis.articleCount },
  { label: '评论', value: statis.commentCount },
  { label: '标签', value: statis.tagCount },
  { label: '友链', value: statis.friendCount },
  { label: '字数', value: `${(statis.totalWords / 10000).toFixed(1)}w` },
  { label: '运行', value: statis.runDays },
]);

/** 站点读数：统计全为 0 时不再展示一排假零 */
const hasStats = computed(
  () =>
    statis.articleCount > 0 ||
    statis.commentCount > 0 ||
    statis.tagCount > 0 ||
    statis.friendCount > 0
);

/** 留言速览：取最新 3 条 */
const wallPeek = computed(() => wallList.slice(0, 3));

/** 友链索引：最多 6 条，真实数据为空时不渲染 */
const friendPeek = computed(() => friendList.slice(0, 6));
const hostOf = (url: string) => url.replace(/^https?:\/\//, '').split('/')[0];
const pad = (n: number) => String(n).padStart(2, '0');

useSection('site/home');
</script>

<template>
  <div>
    <!-- 首页铺底背景：按主题切换，叠一层点阵网格保持 HUD 一致性 -->
    <div
      v-if="homeBackground"
      class="home-background"
      :class="{ 'home-background--dark': config.isDark }"
      :style="{ backgroundImage: `url(${homeBackground})` }"
      aria-hidden="true"
    />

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
            <!-- 容器在 <768 不留边，这层自己补 10px；卡间距 14px 对齐参考图，桌面贴版心 -->
            <div class="flex flex-col gap-3.5 md:px-0">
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
              <div v-if="hasStats" class="home-readout">
                <div v-for="r in readouts" :key="r.label" class="home-readout__cell">
                  <span class="home-readout__num">[ {{ r.value }} ]</span>
                  <span class="home-readout__label">{{ r.label }}</span>
                </div>
              </div>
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
              <div v-if="tagList.length" class="home-tags">
                <RouterLink
                  v-for="t in tagList"
                  :key="t.id"
                  :to="`/tag/${t.id}`"
                  class="home-tags__item"
                >
                  <span class="home-tags__name">[ {{ t.name }} ]</span>
                  <span class="home-tags__count">{{ t.articleCount }}</span>
                </RouterLink>
              </div>
              <EmptyState v-else compact text="暂无标签索引" hint="给文章添加标签后自动汇总" />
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

            <!-- 04 友链索引：与友链页的完整卡片不同，这里做紧凑终端目录 -->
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
/* 首页背景图固定在视口底层，再叠一层点阵网格；不拦截任何交互 */
.home-background {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  opacity: 0.14;

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background-image: radial-gradient(circle, var(--hud-dot) 1px, transparent 1px);
    background-size: 22px 22px;
  }

  &--dark {
    opacity: 0.2;
  }
}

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

/* 01 数据读数条：等分格 + 方括号终端读数 */
.home-readout {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border: 1px solid var(--hud-line);
  background: var(--hud-panel);

  &__cell {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 8px;
    padding: 14px 8px;
    border-right: 1px solid var(--hud-line);
    border-bottom: 1px solid var(--hud-line);

    &:nth-child(3n) {
      border-right: 0;
    }

    &:nth-last-child(-n + 3) {
      border-bottom: 0;
    }
  }

  &__num {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 15px;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__label {
    font-size: 11px;
    color: var(--hud-sub);
  }
}

/* 02 标签索引：方括号流，hover 变红 */
.home-tags {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  &__item {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 7px 10px;
    border: 1px solid var(--hud-line);
    background: var(--hud-panel);
    text-decoration: none;
    transition: border-color 0.18s ease, background-color 0.18s ease;

    &:hover {
      border-color: var(--hud-red);

      .home-tags__name {
        color: var(--hud-red);
      }
    }
  }

  &__name {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 12px;
    color: var(--hud-text);
    transition: color 0.18s ease;
  }

  &__count {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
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

@media (max-width: 639px) {
  .home-readout {
    grid-template-columns: repeat(2, minmax(0, 1fr));

    &__cell {
      &:nth-child(3n) {
        border-right: 1px solid var(--hud-line);
      }
      &:nth-child(2n) {
        border-right: 0;
      }
      &:nth-last-child(-n + 3) {
        border-bottom: 1px solid var(--hud-line);
      }
      &:nth-last-child(-n + 2) {
        border-bottom: 0;
      }
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-tags__item,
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
