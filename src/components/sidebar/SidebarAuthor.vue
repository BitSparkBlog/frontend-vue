<script setup lang="ts">
import { statis, webConfig } from '@/data';
const brandIcons = ['github', 'gitee', 'qq', 'weixin', 'csdn', 'juejin'];

/* 复用站点统计，避免卡片里硬编码与数据源脱节 */
const stats = [
  { value: String(statis.articleCount), label: '文章' },
  { value: String(statis.friendCount), label: '友链' },
  { value: String(statis.runDays), label: '运行天' },
];
</script>

<template>
  <section class="author hud-frame bg-surface dark:bg-black-b" aria-label="站长信息">
    <!-- 顶部红色渐隐背景，颜色跟随主题 token -->
    <div class="author__banner" aria-hidden="true" />

    <!-- 顶部 HUD 标尺头 -->
    <div class="author__head" aria-hidden="true">
      <span class="author__head-id">// PROFILE_01</span>
      <span class="author__head-rule" />
    </div>

    <div class="author__body">
      <!-- 头像：硬边方块 + 右下角红色角标 -->
      <div class="author__avatar-wrap">
        <img
          :src="webConfig.avatar"
          alt="站长头像"
          class="author__avatar"
          width="88"
          height="88"
          loading="lazy"
          draggable="false"
        />
      </div>

      <h3 class="author__name">{{ webConfig.name }}</h3>
      <span class="author__role">{{ webConfig.role }}</span>
      <p class="author__bio">{{ webConfig.bio }}</p>

      <!-- 身份与位置 -->
      <div class="author__meta">
        <span class="author__meta-item">
          <AppIcon name="location-dot" />
          <span>{{ webConfig.location }}</span>
        </span>
        <a class="author__meta-item author__meta-item--link" :href="`mailto:${webConfig.email}`">
          <AppIcon name="envelope" />
          <span>{{ webConfig.email }}</span>
        </a>
      </div>

      <!-- 社交：方形硬边按钮 -->
      <div class="author__social">
        <a
          v-for="item in webConfig.social"
          :key="item.name"
          :href="item.url"
          target="_blank"
          rel="noopener noreferrer"
          :title="item.name"
          :aria-label="item.name"
          class="author__social-item"
        >
          <img
            v-if="item.type === 'image' && item.image"
            :src="item.image"
            :alt="item.name"
            class="author__social-img"
          />
          <AppIcon v-else :name="item.icon" :type="brandIcons.includes(item.icon) ? 'brand' : 'solid'" />
        </a>
      </div>
    </div>

    <!-- 统计：三等分，整数行高，不破坏侧栏高度链 -->
    <div class="author__stats">
      <div v-for="stat in stats" :key="stat.label" class="author__stat">
        <span class="author__stat-num">{{ stat.value }}</span>
        <span class="author__stat-label">{{ stat.label }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.author {
  position: relative;
  display: flex;
  flex-direction: column;
  /* 固定整数高度：侧栏后续面板标题线的像素对齐依赖此值 */
  height: 400px;
  overflow: hidden;
  border-radius: 0;

  &__banner {
    position: absolute;
    inset: 0 0 auto 0;
    height: 260px;
    pointer-events: none;
    background: linear-gradient(
      180deg,
      color-mix(in srgb, var(--hud-red) 18%, transparent) 0%,
      color-mix(in srgb, var(--hud-red) 5%, transparent) 55%,
      transparent 100%
    );
  }

  &__head {
    position: relative;
    z-index: 1;
    display: flex;
    flex: none;
    height: 28px;
    align-items: center;
    gap: 10px;
    padding: 0 16px;
  }

  &__head-id {
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.08em;
    line-height: 12px;
    color: var(--hud-red);
    font-variant-numeric: tabular-nums;
  }

  &__head-rule {
    flex: 1 1 auto;
    height: 4px;
    background: repeating-linear-gradient(90deg, var(--hud-red) 0 1px, transparent 1px 12px);
  }

  &__body {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 24px 16px 0;
  }

  &__avatar-wrap {
    position: relative;
    width: 88px;
    height: 88px;

    /* 右下角红色角标，呼应侧栏其它块的编号语言 */
    &::after {
      content: '';
      position: absolute;
      right: -3px;
      bottom: -3px;
      width: 10px;
      height: 10px;
      background: var(--hud-red);
      pointer-events: none;
    }
  }

  &__avatar {
    display: block;
    width: 88px;
    height: 88px;
    border: 1px solid var(--hud-red);
    border-radius: 0;
    object-fit: cover;
    background: var(--hud-panel-2);
  }

  &__name {
    margin-top: 10px;
    font-size: 17px;
    font-weight: 700;
    line-height: 22px;
    color: var(--hud-white);
  }

  &__role {
    margin-top: 6px;
    padding: 1px 8px;
    border: 1px solid var(--hud-red);
    border-radius: 0;
    font-size: 10px;
    font-weight: 700;
    line-height: 16px;
    letter-spacing: 0.06em;
    color: var(--hud-red);
  }

  &__bio {
    display: -webkit-box;
    margin-top: 10px;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    max-width: 100%;
    font-size: 11px;
    line-height: 16px;
    color: var(--hud-text);
    text-align: center;
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px 12px;
    margin-top: 10px;
  }

  &__meta-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    line-height: 16px;
    color: var(--hud-sub) !important;
    text-decoration: none;

    i {
      font-size: 11px;
      color: var(--hud-red);
    }

    &--link:hover {
      color: var(--hud-red) !important;
    }

    &:focus-visible {
      outline: 2px solid var(--hud-red);
      outline-offset: 2px;
    }
  }

  &__social {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin-top: 14px;
  }

  &__social-item {
    display: inline-flex;
    width: 32px;
    height: 32px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-line);
    border-radius: 0;
    background: transparent;
    /* 全局 a:not(...) 会把站内链接刷成蓝色，这里必须提权 */
    color: var(--hud-sub) !important;
    font-size: 14px;
    transition: border-color 0.2s ease, color 0.2s ease;

    &:hover {
      border-color: var(--hud-red);
      color: var(--hud-red) !important;
    }

    &:focus-visible {
      outline: 2px solid var(--hud-red);
      outline-offset: 2px;
    }
  }

  /* 图片型社交图标：保持方框硬边，图片在框内等比 contain */
  &__social-img {
    display: block;
    width: 20px;
    height: 20px;
    object-fit: contain;
  }

  &__stats {
    position: relative;
    z-index: 1;
    display: grid;
    flex: none;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-top: auto;
    height: 72px;
  }

  &__stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
  }

  &__stat-num {
    font-size: 15px;
    font-weight: 700;
    line-height: 18px;
    color: var(--hud-red);
    font-variant-numeric: tabular-nums;
  }

  &__stat-label {
    font-size: 10px;
    line-height: 14px;
    color: var(--hud-sub);
  }
}

@media (prefers-reduced-motion: reduce) {
  .author__social-item {
    transition: none;
  }
}
</style>
