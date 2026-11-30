<script setup lang="ts">
import LikeButton from './LikeButton.vue';
import ArticleShare from './ArticleShare.vue';
/**
 * ArticleActionBar —— 文章底部操作栏
 *
 * HUD 终端控制条：hud-frame 网格底 + 四角角标，内部「点赞 | 分享 | 评论」三段
 * 用同一控件高度与字体节奏，段间 1px 竖线分隔。
 */
defineProps<{
  articleId: string;
  title: string;
  description?: string;
  cover?: string;
  createTime?: string;
  view?: number;
  likeCount?: number;
  liked?: boolean;
  likeDisabled?: boolean;
  shareCount?: number;
  commentCount?: number;
}>();

defineEmits<{ (e: 'like'): void; (e: 'share'): void }>();

/** 滚动到评论区，留 100px 让吸顶导航不挡住标题 */
function scrollToComment() {
  const el = document.getElementById('article-comment');
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 100;
  window.scrollTo({ top, behavior: 'smooth' });
}
</script>

<template>
  <div class="action-bar">
    <div class="action-bar__pill hud-frame">
      <LikeButton
        :count="likeCount ?? 0"
        :liked="liked ?? false"
        :disabled="likeDisabled ?? false"
        @like="$emit('like')"
      />

      <span class="action-bar__divider" aria-hidden="true" />

      <ArticleShare
        :article-id="articleId"
        :title="title"
        :description="description"
        :cover="cover"
        :create-time="createTime"
        :view="view"
        :like-count="likeCount"
        :share-count="shareCount"
        @share="$emit('share')"
      />

      <span class="action-bar__divider" aria-hidden="true" />

      <button type="button" class="action-bar__comment" aria-label="查看评论" @click="scrollToComment">
        <AppIcon name="ri-chat-3-line" :size="18" class="action-bar__comment-icon" />
        <span class="action-bar__count">{{ commentCount ?? 0 }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.action-bar {
  display: flex;
  justify-content: center;
  margin: 2rem 0;

  &__pill {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 10px 14px;
    border: 1px solid var(--hud-line-2);
    background-color: var(--hud-panel);
    font-family: var(--hud-font);

    /* 三段控件统一尺寸：HUD 终端读数节奏。子组件仅在此容器内被覆盖，
       Hero 里的 LikeButton 不受影响。 */
    :deep(.lb-min),
    :deep(.as-trigger),
    :deep(.action-bar__comment) {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      height: 32px;
      padding: 0 12px;
      border: 0;
      font-family: 'SFMono-Regular', Consolas, monospace;
      font-size: 12px;
      font-weight: 600;
      line-height: 1;
      color: var(--hud-sub);
      background: transparent;
      cursor: pointer;
      transition: color 0.2s, background-color 0.2s;

      &:hover,
      &:focus-visible {
        outline: none;
        color: var(--hud-red);
        background-color: rgb(230 57 70 / 8%);
      }
    }

    :deep(.lb-min__icon),
    :deep(.as-trigger__icon),
    :deep(.action-bar__comment-icon) {
      color: var(--hud-red);
      font-size: 15px;
    }
  }

  &__divider {
    flex: none;
    width: 1px;
    height: 20px;
    background-color: var(--hud-line-2);
  }

  &__count {
    font-variant-numeric: tabular-nums;
  }
}
</style>
