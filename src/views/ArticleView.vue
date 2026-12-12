<script setup lang="ts">
import { useSections } from '@/composables/useSection';
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useConfigStore } from '@/stores/config';
import { loadSection, siteData } from '@/stores/siteState';
import { getArticleLikeStateRequest, setArticleLikeRequest, recordArticleViewRequest } from '@/api/site';
import { getVisitorId } from '@/utils';
import heroDark from '@/assets/image/hero_black.jpg';
import heroLight from '@/assets/image/hero_white.jpg';
import { extractArticleHeadings } from '@/utils/markdown';
import Slide from '@/components/home/Slide.vue';
import TheContainer from '@/components/layout/TheContainer.vue';
import TheSidebar from '@/components/sidebar/TheSidebar.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import MD from '@/components/article/MD.vue';
import ArticleSummary from '@/components/article/ArticleSummary.vue';
import ArticleActionBar from '@/components/article/ArticleActionBar.vue';
import ArticleTag from '@/components/article/ArticleTag.vue';
import ArticleCopyright from '@/components/article/ArticleCopyright.vue';
import ArticleUpAndDown from '@/components/article/ArticleUpAndDown.vue';
import ArticleRandom from '@/components/article/ArticleRandom.vue';
import ArticleComment from '@/components/article/ArticleComment.vue';
import ArticleResourceCard from '@/components/article/ArticleResourceCard.vue';
import ArticleTOC from '@/components/article/ArticleTOC.vue';
import ReadingProgress from '@/components/article/ReadingProgress.vue';
import LikeButton from '@/components/article/LikeButton.vue';

const route = useRoute();
// 文章 id 是 UUID 字符串，不能 Number()，否则 NaN 导致永远匹配不到文章
const articleId = computed(() => String(route.params.id ?? ''));
const article = computed(() => siteData.articleDetail);
const adjacent = computed(() => ({
  prev: siteData.articlePrev ?? undefined,
  next: siteData.articleNext ?? undefined,
}));
const headings = computed(() => extractArticleHeadings(article.value?.content ?? ''));

const config = useConfigStore();
/** 文章顶部 slide__bg：封面优先；无封面时回退后台按主题设置的 Hero 背景，最后回退内置图 */
const heroImage = computed(() => {
  if (article.value?.cover) return article.value.cover;
  const configured = config.isDark
    ? siteData.webConfig.homeBgDark ?? ''
    : siteData.webConfig.homeBgLight ?? '';
  return configured || (config.isDark ? heroDark : heroLight);
});

/* 点赞 / 分享 / 阅读计数：Hero 与底部操作栏共享同一份数据 */
const likeCount = ref(article.value?.likeCount ?? 0);
const shareCount = ref(article.value?.shareCount ?? 0);
const readCount = ref(article.value?.readCount ?? 0);
const visitorId = getVisitorId();
const liked = ref(false);
const likePending = ref(false);
const likeError = ref('');

/** 同步单一数据源，避免 section 后续合并时把点赞数覆盖回旧值 */
function syncArticleLikeCount(count: number) {
  const source = siteData.articleDetail;
  if (source && String(source.id) === articleId.value) source.likeCount = count;
}

/** 同步阅读数到单一数据源，避免 section 合并时把计数覆盖回旧值 */
function syncArticleReadCount(count: number) {
  const source = siteData.articleDetail;
  if (source && String(source.id) === articleId.value) source.readCount = count;
}

/* 文章 ID 变化时单独取详情、上报阅读数并读取点赞状态；三者互不阻塞 */
watch(
  articleId,
  async (id) => {
    liked.value = false;
    likeError.value = '';
    siteData.articleDetail = null;
    siteData.articlePrev = null;
    siteData.articleNext = null;
    if (!id) return;
    void loadSection('site', 'articleDetail', { id }).catch(() => {
      // 正文加载失败时由模板空状态兜底，不阻断其它交互
    });
    if (!visitorId) return;
    // 阅读数：服务端按 visitorId 去重，首次访问才递增
    void recordArticleViewRequest(id, visitorId)
      .then((state) => {
        readCount.value = state.readCount;
        syncArticleReadCount(state.readCount);
      })
      .catch(() => {
        // 阅读体验优先：上报失败不阻断正文
      });
    try {
      const state = await getArticleLikeStateRequest(id, visitorId);
      liked.value = state.liked;
      likeCount.value = state.likeCount;
      syncArticleLikeCount(state.likeCount);
    } catch {
      // 阅读体验优先：状态查询失败不阻断正文
    }
  },
  { immediate: true },
);

/* section 异步到达后同步计数，避免停留在初始的 0 */
watch(article, (value) => {
  likeCount.value = value?.likeCount ?? 0;
  shareCount.value = value?.shareCount ?? 0;
  readCount.value = value?.readCount ?? 0;
});

async function onLike() {
  if (likePending.value || !visitorId || !articleId.value) return;
  likePending.value = true;
  likeError.value = '';
  const action = liked.value ? 'unlike' : 'like';
  try {
    const state = await setArticleLikeRequest(articleId.value, { visitorId, action });
    liked.value = state.liked;
    likeCount.value = state.likeCount;
    syncArticleLikeCount(state.likeCount);
  } catch (error) {
    likeError.value = error instanceof Error ? error.message : '点赞失败，请稍后重试';
  } finally {
    likePending.value = false;
  }
}

function onShare() {
  shareCount.value += 1;
}

/** YYYY-MM-DD HH:mm，与源站 dayjs 格式一致 */
function formatDateTime(value: string | number) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

useSections(['site/commentList', 'site/paymentChannels']);
</script>

<template>
  <div v-if="article" class="article-page">
    <ReadingProgress />

    <!-- Hero -->
    <div id="article-hero">
      <Slide :image="heroImage" :starry="true">
        <div class="hero-inner">
          <p class="hero-eyebrow">// ARTICLE_FILE · NO.{{ String(article.id).padStart(4, '0') }}</p>

          <h1 class="hero-title">
            <span class="hero-title__bracket">[</span>
            {{ article.title }}
            <span class="hero-title__bracket">]</span>
          </h1>

          <div class="hero-meta">
            <span v-if="article.cateList?.[0]" class="hero-meta__cate">
              <span class="hero-meta__cate-text">{{ article.cateList[0].name }}</span>
            </span>

            <span class="hero-meta__item">
              <AppIcon name="fire" class="hero-meta__icon" />
              <span>{{ readCount }}</span>
            </span>

            <span class="hero-meta__item">
              <AppIcon name="comment-dots" class="hero-meta__icon" />
              <span>{{ article.commentCount }}</span>
            </span>

            <span class="hero-meta__like">
              <LikeButton
                variant="hero"
                :count="likeCount"
                :liked="liked"
                :disabled="likePending"
                @like="onLike"
              />
            </span>

            <span class="hero-meta__item">
              <AppIcon name="clock" class="hero-meta__icon" />
              <span>{{ formatDateTime(article.createTime) }}</span>
            </span>
          </div>
        </div>
      </Slide>
    </div>

    <!-- 正文 + 首页同款侧边栏：宽屏三区（目录 / 正文 / 侧栏），窄屏单列 -->
    <TheContainer>
      <div class="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div class="min-w-0">
          <div class="article-body">
            <ArticleTOC :headings="headings">
            <ArticleSummary :abstract="article.abstract" />

            <ArticleResourceCard v-if="article.resource" :resource="article.resource" :article-id="article.id" />

            <MD :content="article.content" />

            <ArticleActionBar
              :article-id="article.id"
              :title="article.title"
              :description="article.abstract"
              :cover="article.cover"
              :create-time="article.createTime"
              :view="readCount"
              :like-count="likeCount"
              :liked="liked"
              :like-disabled="likePending"
              :share-count="shareCount"
              :comment-count="article.commentCount"
              @like="onLike"
              @share="onShare"
            />
            <p v-if="likeError" class="article-like-error">[ {{ likeError }} ]</p>

            <div class="article-tail">
              <ArticleTag :tags="article.tagList ?? []" />
              <ArticleCopyright />
              <ArticleRandom :current-id="articleId" />
              <ArticleUpAndDown :prev="adjacent.prev" :next="adjacent.next" />
              <ArticleComment :article-id="article.id" />
            </div>
            </ArticleTOC>
          </div>
        </div>

        <TheSidebar />
      </div>
    </TheContainer>
  </div>

  <!-- 文章不存在 -->
  <div v-else class="px-4 pt-[120px]">
    <EmptyState text="文章不存在或已被删除" />
    <div class="flex justify-center">
      <RouterLink to="/" class="bg-[var(--hud-red)] px-5 py-2 text-sm text-white">返回首页</RouterLink>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* ---------------- Hero ---------------- */
/* 文章封面是“图 + 暗罩”表面，前景统一走 on-media token，不随页面主题翻转。
   首页 Hero 的深色字/白色高光属于另一套语义，不要在这里复用。 */
#article-hero :deep(.slide__overlay) {
  background-color: var(--hud-article-hero-scrim);
}

.hero-inner {
  position: absolute;
  top: 58%;
  left: 50%;
  width: 88%;
  translate: -50% -50%;
  color: var(--hud-on-media);
  text-align: center;
  pointer-events: none;

  @media (min-width: 640px) {
    top: 50%;
    width: 76%;
  }
  @media (min-width: 1024px) {
    width: 66%;
  }
  @media (min-width: 1280px) {
    width: 58%;
  }
}

.hero-eyebrow {
  margin: 0 0 1rem;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.18em;
  line-height: 1;
  color: var(--hud-on-media-sub);
}

.hero-title {
  margin-bottom: 1.25rem;
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1.45;
  letter-spacing: 0.03em;
  text-wrap: balance;
  text-shadow: var(--hud-on-media-shadow);

  &__bracket {
    color: var(--hud-on-media-red);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-weight: 400;
  }

  @media (min-width: 640px) {
    margin-bottom: 1.5rem;
    font-size: 1.5rem;
  }
  @media (min-width: 1024px) {
    font-size: 1.875rem;
  }
  @media (min-width: 1280px) {
    font-size: 2.125rem;
  }
}

.hero-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px 14px;
  font-size: 0.75rem;
  font-family: 'SFMono-Regular', Consolas, monospace;
  color: var(--hud-on-media-sub);

  @media (min-width: 640px) {
    gap: 6px 28px;
    font-size: 0.8125rem;
  }
}

.hero-meta__cate {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  padding: 3px 8px;
  border: 1px solid var(--hud-on-media-red);
  letter-spacing: 0.06em;
  line-height: 1;
  color: var(--hud-on-media-red);
  white-space: nowrap;

  /* 左上角标：HUD 设备面板语言，与硬边同色 */
  &::before {
    content: '';
    position: absolute;
    top: -1px;
    left: -1px;
    width: 4px;
    height: 4px;
    background: var(--hud-on-media-red);
  }
}

.hero-meta__cate-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hero-meta__item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

/* HUD 读数图标：统一媒体红，无圆底 */
.hero-meta__icon {
  font-size: 0.85rem;
  color: var(--hud-on-media-red);
}

.hero-meta__like {
  display: inline-flex;
  align-items: center;
  pointer-events: auto;
}

/* ---------------- 正文 ---------------- */
.article-body {
  position: relative;
  width: 100%;
  min-width: 0;
}

.article-tail {
  width: 100%;
}

.article-page__meta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 2rem 0 3rem;
  font-size: 0.75rem;
  color: var(--hud-sub);
}

.article-like-error {
  margin: -1rem 0 2rem;
  text-align: center;
  font-family: var(--hud-font);
  font-size: 12px;
  color: var(--hud-red);
}
</style>
