<script setup lang="ts">
import { ref } from 'vue';
import { articleList } from '@/data';

/**
 * ArticleRandom —— 随机推荐
 * HUD 取景框：hud-frame 网格底 + 四角角标，图片嵌在内缩框里，
 * 顶部编号/分类、底部标题/读数全部走终端语言，明暗主题通用。
 */
function pickRandom(size: number) {
  const copy = [...articleList];
  const result = [];
  while (result.length < size && copy.length) {
    result.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  }
  return result;
}

const list = ref(pickRandom(8));
const pad = (n: number, len = 2) => String(n).padStart(len, '0');
const shortDate = (value?: string) => value?.slice(0, 10) ?? '';
</script>

<template>
  <section v-if="list.length" class="random">
    <header class="random__head">
      <span class="random__square" aria-hidden="true" />
      <h3 class="random__title">随机推荐</h3>
      <span class="random__en">// RANDOM</span>
      <span class="random__count">[ {{ pad(list.length) }} ]</span>
    </header>

    <div class="random__scroller hide_sliding">
      <div class="random__track">
        <RouterLink
          v-for="(item, i) in list"
          :key="item.id"
          :to="`/article/${item.id}`"
          class="random__card hud-frame"
          :aria-label="item.title"
        >
          <div class="random__media">
            <img v-if="item.cover" :src="item.cover" :alt="item.title" loading="lazy" class="random__img" />
            <div v-else class="random__placeholder" />
            <span class="random__veil" aria-hidden="true" />
            <span class="random__scan" aria-hidden="true" />

            <span class="random__no">{{ pad(i + 1) }}</span>
            <span v-if="item.cateList?.[0]" class="random__cate">{{ item.cateList[0].name }}</span>

            <div class="random__foot">
              <h4 class="random__caption">{{ item.title }}</h4>
              <p class="random__meta">
                <span>{{ pad(item.readCount ?? 0, 3) }} READS</span>
                <span>{{ shortDate(item.createTime) }}</span>
              </p>
            </div>
          </div>
        </RouterLink>
      </div>
    </div>

    <p class="random__hint">[ &larr; DRAG TO EXPLORE &rarr; ]</p>
  </section>
</template>

<style scoped lang="scss">
.random {
  margin-top: 2rem;

  &__head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 1rem;
    padding: 10px 12px;
    border: 1px solid var(--hud-line);
    background: var(--hud-panel);
    font-family: var(--hud-font);
  }

  &__square {
    flex: none;
    width: 10px;
    height: 10px;
    background: var(--hud-red);
  }

  &__title {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.06em;
    line-height: 1;
    color: var(--hud-white);
  }

  &__en {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.16em;
    color: var(--hud-sub);
  }

  &__count {
    margin-left: auto;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.1em;
    color: var(--hud-red);
  }

  &__scroller {
    overflow-x: auto;
    padding: 4px 0 10px;
    border-bottom: 1px solid var(--hud-line);
  }

  &__track {
    display: flex;
    gap: 14px;
    min-width: min-content;
  }

  &__card {
    flex: none;
    display: block;
    width: 252px;
    padding: 6px;
    border: 1px solid var(--hud-line-2);
    background-color: var(--hud-panel);
    font-family: var(--hud-font);
    transition: border-color 0.2s;

    &:hover {
      border-color: var(--hud-red);

      .random__img {
        scale: 1.05;
      }

      .random__no {
        color: #fff;
        background: var(--hud-red);
        border-color: var(--hud-red);
      }
    }
  }

  &__media {
    position: relative;
    width: 100%;
    height: 156px;
    overflow: hidden;
  }

  &__img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: scale 0.5s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &__placeholder {
    position: absolute;
    inset: 0;
    background-color: var(--hud-panel-2);
  }

  /* 图片上的文字遮罩固定走深色渐变，保证白字可读（不跟随主题背景） */
  &__veil {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(
      180deg,
      rgb(0 0 0 / 48%) 0%,
      rgb(0 0 0 / 12%) 32%,
      rgb(0 0 0 / 80%) 100%
    );
  }

  /* 极淡扫描线，呼应 HUD 终端质感 */
  &__scan {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0.14;
    background: repeating-linear-gradient(
      0deg,
      transparent 0 3px,
      rgb(0 0 0 / 55%) 3px 4px
    );
  }

  &__no {
    position: absolute;
    top: 10px;
    left: 10px;
    z-index: 3;
    padding: 3px 6px;
    border: 1px solid rgb(255 255 255 / 32%);
    background: rgb(0 0 0 / 58%);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
    line-height: 1;
    color: var(--hud-red);
    transition: color 0.2s, background-color 0.2s, border-color 0.2s;
  }

  &__cate {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 3;
    max-width: calc(100% - 60px);
    overflow: hidden;
    padding: 3px 6px;
    border: 1px solid rgb(255 255 255 / 32%);
    background: rgb(0 0 0 / 58%);
    font-size: 10px;
    letter-spacing: 0.06em;
    line-height: 1;
    color: #fff;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__foot {
    position: absolute;
    right: 12px;
    bottom: 12px;
    left: 12px;
    z-index: 3;
  }

  &__caption {
    margin: 0 0 6px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.4;
    color: #fff;
    overflow-wrap: anywhere;
  }

  &__meta {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    margin: 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.05em;
    color: rgb(255 255 255 / 68%);
  }

  &__hint {
    margin: 10px 0 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.14em;
    text-align: right;
    color: var(--hud-sub);
  }

  @media (prefers-reduced-motion: reduce) {
    &__img {
      transition: none;
    }
  }
}
</style>
