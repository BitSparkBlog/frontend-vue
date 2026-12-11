<script setup lang="ts">
import { computed } from 'vue';
import type { Article } from '@/types';
import { dayFormat } from '@/utils/dayFormat';
const props = defineProps<{ article: Article }>();

const fullDate = computed(() => dayFormat(props.article.createTime));
/** 参考图底部第一项是红色分类名 */
const category = computed(() => props.article.cateList?.[0]?.name ?? '未分类');
/** 置顶：接口 is_top → camel() → isTop（0/1 或 boolean），真值才渲染，不 mock */
const isPinned = computed(() => Number(props.article.isTop) === 1);
const hasCover = computed(() => !!props.article.cover?.trim());
/** 付费资源：列表接口已下发 resource.mode / amountCent，这里只做展示 */
const paidPrice = computed(() => {
  const resource = props.article.resource;
  return resource?.mode === 'paid' ? `¥ ${(resource.amountCent / 100).toFixed(2)}` : '';
});
</script>

<template>
  <!--
    长条文字卡（参考图）：标题 / 摘要 / 分类+时间+浏览量。
    有封面时在右侧补一张缩略图，无封面保持纯文字布局。
    整卡是链接（meta 里没有其它链接，不会嵌套 <a>），四角都可点。
  -->
  <RouterLink :to="`/article/${article.id}`" class="post-card" :class="{ 'post-card--with-cover': hasCover }">
    <div class="post-card__body">
      <h3 class="post-card__title">
        <span v-if="isPinned" class="post-card__pin" aria-label="置顶">TOP</span>{{ article.title }}
      </h3>

      <p class="post-card__desc">{{ article.abstract }}</p>

      <div class="post-card__meta">
        <span class="post-card__cate">{{ category }}</span>
        <span class="post-card__stat">
          <AppIcon name="clock" size="11px" />
          {{ fullDate }}
        </span>
        <span class="post-card__stat">
          <AppIcon name="eye" size="11px" />
          {{ article.readCount }}
        </span>
        <span v-if="paidPrice" class="post-card__price">付费 {{ paidPrice }}</span>
      </div>
    </div>

    <img v-if="hasCover" :src="article.cover" :alt="article.title" loading="lazy" class="post-card__thumb" />
  </RouterLink>
</template>

<style scoped lang="scss">
.post-card {
  display: flex;
  min-height: 118px;
  padding: 16px;
  border: 1px solid var(--hud-line);
  border-radius: 0;
  background-color: var(--hud-panel);
  font-family: var(--hud-font);
  /* HUD 规范：hover 只提亮边框与标题，禁止缩放/阴影 */
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
    background-color: var(--hud-panel-2);

    .post-card__title {
      color: var(--hud-red);
    }
  }

  /* 有封面：左侧文字 + 右侧缩略图 */
  &--with-cover {
    gap: 16px;
  }

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }

  &__thumb {
    flex: none;
    width: 108px;
    height: 84px;
    border: 1px solid var(--hud-line-2);
    object-fit: cover;
  }

  &__title {
    overflow: hidden;
    font-size: 16px;
    font-weight: 700;
    line-height: 1.35;
    color: var(--hud-white);
    white-space: nowrap;
    text-overflow: ellipsis;
    transition: color 0.2s ease;
  }

  /* 置顶徽标：1px 红框方角 + 等宽编号感，沿用后台文章管理的 TOP 语言 */
  &__pin {
    display: inline-block;
    margin-right: 8px;
    padding: 1px 5px;
    border: 1px solid var(--hud-red);
    border-radius: 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    font-weight: 700;
    line-height: 1.4;
    vertical-align: 2px;
    color: var(--hud-red);
  }

  &__desc {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    font-size: 12px;
    line-height: 1.5;
    color: var(--hud-sub);
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 18px;
    margin-top: auto;
    font-size: 11px;
    line-height: 1;
  }

  &__cate {
    color: var(--hud-red);
  }

  &__stat {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--hud-sub);
  }

  &__price {
    font-family: 'SFMono-Regular', Consolas, monospace;
    color: var(--hud-red);
    white-space: nowrap;
  }
}

@media (max-width: 640px) {
  .post-card {
    &--with-cover {
      gap: 10px;
    }

    &__body {
      gap: 8px;
    }

    &__title {
      font-size: 15px;
    }

    &__thumb {
      width: 84px;
      height: 68px;
    }
  }
}
</style>
