<script setup lang="ts">
import { computed } from 'vue';
import { cateList } from '@/data';
import AppIcon from '@/components/common/AppIcon.vue';

/**
 * 分类卡片 —— 首页「最新文章」上方的一排入口卡。
 * 参考图：网格底 + 四角红色 L 角标 + 左上图标栏 + 标题/副标题/篇数。
 * 取前 6 个分类：桌面一行 6 张正好铺满，移动端退化为两列。
 * HUD 规范：无圆角、无阴影；明暗两套配色走 --hud-* token。
 */
// 用 computed 跟随异步站点数据；后台改分类图标后无需刷新即可生效
// showOnHome 缺省视为 true：兼容后端尚未输出该字段的旧数据
const items = computed(() => cateList.filter((cate) => cate.showOnHome !== false).slice(0, 6).map((cate) => ({
  ...cate,
  description: cate.description ?? '',
})));
</script>

<template>
  <div class="cate-cards">
    <RouterLink
      v-for="(item, i) in items"
      :key="item.id"
      v-reveal="{ delay: i * 40 }"
      :to="`/cate/${item.id}`"
      class="cate-card"
    >
      <!-- 四角红色 L 角标：左上、右下（参考图） -->
      <span class="cate-card__corner cate-card__corner--tl" aria-hidden="true" />
      <span class="cate-card__corner cate-card__corner--br" aria-hidden="true" />

      <!-- 左侧图标栏：后台配置了图标则显示，未配置时回退尖括号 -->
      <AppIcon
        v-if="item.icon"
        :name="item.icon"
        :size="18"
        class="cate-card__icon"
        aria-hidden="true"
      />
      <span v-else class="cate-card__bracket" aria-hidden="true">&lt;&nbsp;&gt;</span>

      <!-- 右侧文字栏 -->
      <span class="cate-card__body">
        <span class="cate-card__title">{{ item.name }}</span>
        <span class="cate-card__desc">{{ item.description }}</span>
        <span class="cate-card__count">
          <span class="cate-card__dot" aria-hidden="true" />
          共 {{ item.articleCount }} 篇
        </span>
      </span>
    </RouterLink>
  </div>
</template>

<style scoped lang="scss">
.cate-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 18px;

  /* 平板 3 列 */
  @media (min-width: 560px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  /* 桌面一行 6 张：容器 1200px，每约 141px */
  @media (min-width: 768px) {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 10px;
  }
}

.cate-card {
  position: relative;
  display: flex;
  min-width: 0;
  /* 左右分栏：左侧图标 + 右侧文字 */
  flex-direction: row;
  align-items: flex-start;
  gap: 7px;
  padding: 14px 8px 10px;
  overflow: hidden;
  border: 1px solid var(--hud-line);
  border-radius: 0;
  /* 网格底：14px 间距细线，深浅模式各用一套 token */
  background-color: var(--hud-panel);
  background-image:
    linear-gradient(to right, var(--hud-grid) 1px, transparent 1px),
    linear-gradient(to bottom, var(--hud-grid) 1px, transparent 1px);
  background-position: 6px 6px;
  background-size: 14px 14px;
  color: var(--hud-text);
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);

    .cate-card__corner {
      opacity: 1;
    }

    .cate-card__bracket,
    .cate-card__icon {
      color: var(--hud-red);
    }

    .cate-card__title {
      color: var(--hud-red);
    }
  }

  /* 四角红色 L 角标：两条 1px 短线拼成直角 */
  &__corner {
    position: absolute;
    z-index: 1;
    width: 7px;
    height: 7px;
    opacity: 0.9;
    transition: opacity 0.2s ease;

    &--tl {
      top: 3px;
      left: 3px;
      border-top: 1.5px solid var(--hud-red);
      border-left: 1.5px solid var(--hud-red);
    }

    &--br {
      right: 3px;
      bottom: 3px;
      border-right: 1.5px solid var(--hud-red);
      border-bottom: 1.5px solid var(--hud-red);
    }
  }

  /* 左侧分类图标：与尖括号共用图标栏尺寸，走 HUD 线性风格 */
  &__icon {
    position: relative;
    z-index: 1;
    display: block;
    flex: 0 0 auto;
    padding-top: 1px;
    font-size: 18px;
    line-height: 1.2;
    color: var(--hud-sub);
    transition: color 0.2s ease;
  }

  /* 左侧尖括号 < > 图标栏（未配置图标时的回退） */
  &__bracket {
    position: relative;
    z-index: 1;
    display: block;
    flex: 0 0 auto;
    padding-top: 1px;
    font-family: var(--hud-font);
    font-size: 11px;
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: 0;
    white-space: nowrap;
    color: var(--hud-sub);
    transition: color 0.2s ease;
  }

  &__body {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 1 1 auto;
    min-width: 0;
    flex-direction: column;
    justify-content: flex-end;
    gap: 4px;
    font-family: var(--hud-font);
  }

  &__title {
    display: -webkit-box;
    overflow: hidden;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0;
    line-height: 1.3;
    color: var(--hud-white);
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    transition: color 0.2s ease;
  }

  &__desc {
    overflow: hidden;
    font-size: 9px;
    line-height: 1.35;
    color: var(--hud-sub);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__count {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-top: 2px;
    font-size: 9px;
    line-height: 1;
    color: var(--hud-sub);
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  &__dot {
    flex: none;
    width: 5px;
    height: 5px;
    background: var(--hud-red);
  }
}
</style>
