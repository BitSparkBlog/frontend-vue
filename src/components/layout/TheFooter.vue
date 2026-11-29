<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { webConfig } from '@/data';
import { useConfigStore } from '@/stores/config';
import icpIcon from '@/assets/image/beian.png';
import policeIcon from '@/assets/image/gongan.png';
import animalsArt from '@/assets/image/animals.png';

const { isDark } = storeToRefs(useConfigStore());
const year = new Date().getFullYear();
/** 页脚底色跟随主题：深色用白字版 logo，浅色用黑字版 */
const brandLogoSrc = computed(() => (isDark.value ? webConfig.logoDark : webConfig.logo));

/** 页脚导航：左品牌 + 中快速导航 + 右社交，桌面三列、移动单列 */
const quickLinks = [
  { name: '标签墙', path: '/tags' },
  { name: '数据统计', path: '/data' },
  { name: '相册', path: '/album' },
  { name: '留言墙', path: '/wall' },
  { name: '友情链接', path: '/friend' },
  { name: '关于我', path: '/my' },
];

/** 备案图标：工信部 e 标志 / 公安备案警徽 */
const beianIcons: Record<string, string> = {
  icp: icpIcon,
  police: policeIcon,
};

function pad(n: number) {
  return String(n).padStart(2, '0');
}
</script>

<template>
  <!--
    页脚小动物：sticky bottom-0 让它从页面顶部起一直悬浮在视口底部，
    滚到自然位置（页脚顶边）时停住，再 translateY(25px) 把下半身压进页脚，
    看起来像小动物一路跟着滚动、最后趴在 site-footer 顶边。
  -->
  <div class="footer-animals" aria-hidden="true">
    <div class="footer-animals__stage">
      <img :src="animalsArt" alt="" class="footer-animals__art" width="660" height="80" draggable="false" />
    </div>
  </div>

  <footer class="site-footer">

    <div class="container-page container-page--padded site-footer__inner">
      <div class="site-footer__grid">
        <!-- 站点信息 -->
        <section class="brand">
          <div class="brand__head">
            <img
              :src="brandLogoSrc"
              :alt="webConfig.title"
              class="brand__logo"
              draggable="false"
            />
            <p class="brand__code">// SYSTEM ONLINE · {{ year }}</p>
          </div>
          <p class="brand__desc">{{ webConfig.footer }}</p>
        </section>

        <!-- 快速导航 -->
        <nav class="footer-col" aria-label="快速导航">
          <p class="footer-col__title">
            <span class="footer-col__no">01</span>
            <span>逛逛</span>
            <span class="footer-col__en">EXPLORE</span>
          </p>
          <div class="footer-col__links">
            <RouterLink
              v-for="(link, index) in quickLinks"
              :key="link.path"
              :to="link.path"
              class="footer-link"
            >
              <span class="footer-link__no" aria-hidden="true">{{ pad(index + 1) }}</span>
              {{ link.name }}
            </RouterLink>
          </div>
        </nav>

        <!-- 社交 -->
        <section class="footer-col" aria-label="社交账号">
          <p class="footer-col__title">
            <span class="footer-col__no">02</span>
            <span>关注我</span>
            <span class="footer-col__en">FOLLOW</span>
          </p>
          <div class="social-list">
            <a
              v-for="item in webConfig.social"
              :key="item.name"
              :href="item.url"
              target="_blank"
              rel="noopener noreferrer"
              :aria-label="item.name"
              :title="item.name"
              class="social-link"
            >
              <img
                v-if="item.type === 'image' && item.image"
                :src="item.image"
                :alt="item.name"
                class="social-img"
              />
              <AppIcon
                v-else
                :name="item.icon"
                :type="['github', 'gitee', 'qq', 'weixin', 'csdn', 'juejin'].includes(item.icon) ? 'brand' : 'solid'"
              />
            </a>
          </div>
        </section>
      </div>

      <div class="site-footer__bottom">
        <!-- 备案信息 -->
        <div class="beian-list">
          <a
            v-for="item in webConfig.beian"
            :key="item.type"
            :href="item.url"
            target="_blank"
            rel="noopener noreferrer"
            :title="item.title || item.label"
            class="beian-link"
          >
            <img
              :src="beianIcons[item.type]"
              :alt="item.type === 'icp' ? 'ICP 备案' : '公安备案'"
              class="beian-link__icon"
              loading="eager"
              draggable="false"
            />
            <span>{{ item.label }}</span>
          </a>
        </div>

        <p class="copyright">
          <span class="copyright__tag">// COPYRIGHT</span>
          © {{ year }} {{ webConfig.title }} · {{ webConfig.powered }}
        </p>
      </div>
    </div>
  </footer>
</template>

<style scoped lang="scss">
.footer-animals {
  position: sticky;
  bottom: 0;
  z-index: 30;
  display: flex;
  justify-content: center;
  width: 100%;
  /* 下压量抽成变量：窄屏图片等比缩小后同步收小，保证露出比例一致 */
  --animals-dip: 25px;
  transform: translateY(var(--animals-dip));
  pointer-events: none;

  @media (max-width: 767px) {
    --animals-dip: 16px;
  }

  /* 脚部淡出到页面背景色，悬浮/停靠两种状态都不出现底色断层 */
  &::after {
    content: '';
    position: absolute;
    bottom: var(--animals-dip);
    left: 0;
    width: 100%;
    height: 60%;
    background: linear-gradient(to top, var(--hud-bg), transparent);
  }

  &__stage {
    display: flex;
    justify-content: center;
    width: 100%;
    margin-inline: auto;

    @media (min-width: 1024px) {
      width: 950px;
    }

    @media (min-width: 1280px) {
      width: 1200px;
    }
  }

  &__art {
    display: block;
    width: 660px;
    max-width: 100%;
    height: auto;
    position: relative;
    z-index: 40;
  }
}

.site-footer {
  position: relative;
  border-top: 1px solid var(--hud-line);
  background: var(--hud-panel);
  font-family: var(--hud-font);

  /* 顶边红色刻度线，呼应规范里的标尺标题 */
  &::before {
    content: '';
    position: absolute;
    top: -1px;
    right: 0;
    left: 0;
    height: 1px;
    background: repeating-linear-gradient(90deg, var(--hud-red) 0 10px, transparent 10px 24px);
    pointer-events: none;
  }

  &__inner {
    padding-block: var(--hud-space-5) var(--hud-space-3);
  }

  &__grid {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr) auto;
    gap: var(--hud-space-5);

    @media (max-width: 767px) {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--hud-space-4);
    }
  }

  &__bottom {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--hud-space-2);
    margin-top: var(--hud-space-5);
    padding-top: var(--hud-space-3);
    border-top: 1px solid var(--hud-line);

    @media (max-width: 767px) {
      flex-direction: column;
      justify-content: center;
      text-align: center;
    }
  }
}

.brand {
  display: flex;
  flex-direction: column;
  gap: var(--hud-space-2);

  &__head {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  &__logo {
    display: block;
    width: 172px;
    max-width: 100%;
    height: auto;
  }

  &__code {
    font-size: 10px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--hud-red);
  }

  &__desc {
    max-width: 46ch;
    font-size: 13px;
    line-height: 1.7;
    color: var(--hud-sub);
  }

  @media (max-width: 767px) {
    align-items: center;
    text-align: center;

    &__head {
      align-items: center;
    }

    &__desc {
      max-width: none;
    }
  }
}

.footer-col {
  display: flex;
  flex-direction: column;
  gap: 14px;

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 700;
    color: var(--hud-white);
  }

  &__no {
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: var(--hud-red);
  }

  &__en {
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.18em;
    color: var(--hud-sub);
  }

  &__links {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 24px;
  }

  @media (max-width: 767px) {
    align-items: center;
    text-align: center;

    &__links {
      justify-items: center;
    }
  }
}

.footer-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  line-height: 1.4;
  color: var(--hud-sub) !important;
  text-decoration: none;
  transition: color 0.2s ease;

  &__no {
    font-size: 10px;
    font-variant-numeric: tabular-nums;
    color: var(--hud-sub);
    opacity: 0.6;
  }

  &:hover,
  &:focus-visible {
    color: var(--hud-red) !important;
  }

  &:focus-visible {
    outline: 1px solid var(--hud-red);
    outline-offset: 2px;
  }
}

.social-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* 图片型社交图标：在 40px 硬边方框内等比 contain，移动端自然放大到 44px 容器 */
.social-img {
  display: block;
  width: 24px;
  height: 24px;
  object-fit: contain;
}

.social-link {
  display: inline-flex;
  width: 40px;
  height: 40px;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--hud-line);
  background: transparent;
  font-size: 15px;
  color: var(--hud-sub) !important;
  transition: color 0.2s ease, border-color 0.2s ease;

  &:hover,
  &:focus-visible {
    border-color: var(--hud-red);
    color: var(--hud-red) !important;
  }

  &:focus-visible {
    outline: 1px solid var(--hud-red);
    outline-offset: 2px;
  }

  @media (max-width: 767px) {
    width: 44px;
    height: 44px;
  }
}

.beian-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 16px;
}

.beian-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border: 1px solid var(--hud-line);
  font-size: 11px;
  line-height: 1.4;
  color: var(--hud-sub) !important;
  text-decoration: none;
  transition: color 0.2s ease, border-color 0.2s ease;

  &:hover,
  &:focus-visible {
    border-color: var(--hud-red);
    color: var(--hud-red) !important;
  }

  &:focus-visible {
    outline: 1px solid var(--hud-red);
    outline-offset: 2px;
  }

  &__icon {
    display: block;
    flex: none;
    width: 14px;
    height: 14px;
    object-fit: contain;
  }
}

.copyright {
  font-size: 11px;
  line-height: 1.5;
  color: var(--hud-sub);

  &__tag {
    margin-right: 8px;
    font-size: 10px;
    letter-spacing: 0.12em;
    color: var(--hud-red);
  }
}
</style>
