<script setup lang="ts">
import { computed, ref } from 'vue';
import { wallList as seedWalls, wallColors } from '@/mock';
import { getRelativeTimeLabel } from '@/utils/dayFormat';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import MasonryGrid from '@/components/common/MasonryGrid.vue';

const pad = (n: number) => String(n).padStart(2, '0');

/** 本地新增留言 */
const localWalls = ref(JSON.parse(localStorage.getItem('wall_data') || '[]'));
const walls = computed(() => [...localWalls.value, ...seedWalls]);

/** 分类 tab */
const tabs = [
  { key: '全部', en: 'ALL' },
  { key: '最新', en: 'LATEST' },
  { key: '随机', en: 'RANDOM' },
  { key: '热门', en: 'HOT' },
] as const;
type TabKey = (typeof tabs)[number]['key'];
const activeTab = ref<TabKey>('全部');

const displayWalls = computed(() => {
  switch (activeTab.value) {
    case '最新':
      return [...walls.value].sort((a, b) => (a.createTime < b.createTime ? 1 : -1));
    case '随机':
      return [...walls.value].sort(() => Math.random() - 0.5);
    case '热门':
      return [...walls.value].slice().reverse();
    default:
      return walls.value;
  }
});

/** 便签语义色：由 wallColors 的 4d 透明底改成实色，只用于左侧 3px 竖条标识 */
const toneColors = computed(() => wallColors.map((c) => `#${c.replace('#', '').slice(0, 6)}`));

/* ---------------- 发布留言 ---------------- */
const form = ref({ name: '', content: '', color: 0 });
const formError = ref('');

function submit() {
  if (!form.value.name.trim() || !form.value.content.trim()) {
    formError.value = '昵称与内容不能为空';
    return;
  }
  const item = {
    id: Date.now(),
    name: form.value.name.trim(),
    content: form.value.content.trim(),
    color: form.value.color,
    avatar: `https://picsum.photos/seed/guest-${Date.now()}/100/100`,
    createTime: new Date().toISOString().slice(0, 19).replace('T', ' '),
    address: '来自当前设备',
  };
  localWalls.value = [item, ...localWalls.value];
  localStorage.setItem('wall_data', JSON.stringify(localWalls.value));
  form.value = { name: '', content: '', color: 0 };
  formError.value = '';
  activeTab.value = '全部';
}
</script>

<template>
  <div>
    <PageHeroHeader title="留言墙" subtitle="留下你想说的话，让这里多一点温度">
      <template #extra>
        <p class="wall-hero__count">
          <span class="wall-hero__id">// WALL_FEED</span>
          [ {{ pad(walls.length) }} NOTES ]
        </p>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--wide">
        <!-- Tab：HUD 硬边索引条 -->
        <div class="wall-tabs" role="tablist" aria-label="留言筛选">
          <span class="wall-tabs__square" aria-hidden="true" />
          <span class="wall-tabs__label">FILTER</span>
          <button
            v-for="(tab, i) in tabs"
            :key="tab.key"
            role="tab"
            :aria-selected="activeTab === tab.key"
            class="wall-tab"
            :class="{ 'wall-tab--active': activeTab === tab.key }"
            @click="activeTab = tab.key"
          >
            <span class="wall-tab__no">{{ pad(i + 1) }}</span>
            <span>{{ tab.key }}</span>
            <span class="wall-tab__en">{{ tab.en }}</span>
          </button>
        </div>

        <!-- 发布留言版块：常驻 HUD 面板，替代原悬浮按钮 + 弹窗 -->
        <section class="composer hud-frame">
          <header class="composer__head">
            <span class="composer__square" aria-hidden="true" />
            <h2 class="composer__title">发布留言</h2>
            <span class="composer__en">// POST_NOTE</span>
            <span class="composer__count">[ NEW ]</span>
          </header>

          <div class="composer__body">
            <label class="composer__field">
              <span class="composer__label">NICKNAME / 昵称 *</span>
              <input v-model="form.name" class="composer__input" placeholder="你的昵称" @input="formError = ''" />
            </label>
            <label class="composer__field">
              <span class="composer__label">MESSAGE / 留言内容 *</span>
              <textarea
                v-model="form.content"
                rows="3"
                class="composer__input composer__textarea"
                placeholder="想说的话…"
                @input="formError = ''"
              />
            </label>

            <div class="composer__side">
              <div class="composer__field">
                <span class="composer__label">TONE / 便签标记</span>
                <div class="composer__tones">
                  <button
                    v-for="(c, i) in toneColors"
                    :key="i"
                    class="composer__tone"
                    :class="{ 'is-active': form.color === i }"
                    :style="{ '--tone': c }"
                    :aria-label="`标记颜色 ${i + 1}`"
                    :aria-pressed="form.color === i"
                    @click="form.color = i"
                  />
                </div>
              </div>

              <p v-if="formError" class="composer__error" role="alert">[ ! ] {{ formError }}</p>

              <button class="composer__submit" @click="submit">[ 张贴留言 ]</button>
            </div>
          </div>
        </section>

        <!-- 留言卡片：统一 HUD 面板 + 左侧语义色竖条 + 终端编号 -->
        <MasonryGrid class="wall-notes" :cols="{ xs: 1, sm: 2, md: 3, lg: 4 }" :gap="16">
          <div
            v-for="(item, index) in displayWalls"
            :key="item.id"
            v-reveal="{ delay: (index % 8) * 50 }"
            class="wall-note"
            :style="{ '--tone': toneColors[item.color % toneColors.length] }"
          >
            <div class="wall-note__head">
              <span class="wall-note__no">[ {{ pad(index + 1) }} ]</span>
              <AppIcon name="thumbtack" :size="12" class="wall-note__pin" />
            </div>

            <p class="wall-note__content">{{ item.content }}</p>

            <div class="wall-note__foot">
              <img :src="item.avatar" alt="" class="wall-note__avatar" loading="lazy" />
              <span class="wall-note__name">{{ item.name }}</span>
              <span class="wall-note__time">{{ getRelativeTimeLabel(item.createTime) }}</span>
            </div>
          </div>
        </MasonryGrid>

        <div class="wall-foot">
          <span class="wall-foot__line" aria-hidden="true" />
          <span>// END_OF_FEED · {{ pad(walls.length) }} NOTES LOADED</span>
          <span class="wall-foot__line" aria-hidden="true" />
        </div>
      </div>
    </div>

  </div>
</template>

<style scoped lang="scss">
.wall-hero {
  &__count {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);
  }

  &__id {
    color: var(--hud-red);
  }
}

/* Tab：一条索引带，红方块 + FILTER 标签 + 编号 tab */
.wall-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 1.5rem;
  padding: 12px 14px;
  border: 1px solid var(--hud-line);
  background: var(--hud-panel);
  font-family: var(--hud-font);

  &__square {
    flex: none;
    width: 9px;
    height: 9px;
    background: var(--hud-red);
  }

  &__label {
    margin-right: 4px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.14em;
    color: var(--hud-sub);
  }
}

.wall-tab {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 10px;
  border: 1px solid var(--hud-line-2);
  font-size: 12px;
  line-height: 1;
  color: var(--hud-text);
  background-color: var(--hud-panel);
  transition: border-color 0.2s ease, color 0.2s ease, background-color 0.2s ease;

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__en {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);
  }

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    color: var(--hud-white);
    background-color: rgb(230 57 70 / 6%);
  }

  &--active,
  &--active:hover,
  &--active:focus-visible {
    border-color: var(--hud-red);
    color: #fff;
    background-color: var(--hud-red);

    .wall-tab__no,
    .wall-tab__en {
      color: rgb(255 255 255 / 80%);
    }
  }
}

/* 便签：统一面板 + 左侧 3px 语义色竖条（与 EchoesView 同语言），去掉旋转/图钉/纸张噪点 */
.wall-notes {
  overflow-x: clip;
}

.wall-note {
  position: relative;
  padding: 14px 16px 14px 20px;
  border: 1px solid var(--hud-line);
  background: var(--hud-panel);
  color: var(--hud-text);
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &::before {
    content: '';
    position: absolute;
    top: -1px;
    bottom: -1px;
    left: -1px;
    width: 3px;
    background: var(--tone);
  }

  &:hover {
    z-index: 3;
    border-color: var(--hud-red);
    background-color: rgb(230 57 70 / 4%);
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
    padding-bottom: 9px;
    border-bottom: 1px solid var(--hud-line);
  }

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--hud-red);
  }

  &__pin {
    color: var(--hud-sub);
  }

  &__content {
    font-size: 14px;
    line-height: 1.8;
    color: var(--hud-text);
    word-break: break-word;
  }

  &__foot {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
    padding-top: 10px;
    border-top: 1px solid var(--hud-line);
  }

  &__avatar {
    flex: none;
    width: 26px;
    height: 26px;
    object-fit: cover;
    border: 1px solid var(--hud-line);
  }

  &__name {
    min-width: 0;
    overflow: hidden;
    font-size: 12px;
    font-weight: 600;
    color: var(--hud-white);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__time {
    flex: none;
    margin-left: auto;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
  }
}

.wall-foot {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 2rem;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--hud-sub);
  white-space: nowrap;

  &__line {
    flex: 1;
    height: 1px;
    background: var(--hud-line);
  }
}

/* 发布留言版块：常驻 HUD 面板，桌面左右分栏、移动端单列 */
.composer {
  margin-bottom: 1.5rem;
  padding: 18px 20px 20px;
  border: 1px solid var(--hud-line);
  background: var(--hud-panel);
  font-family: var(--hud-font);

  &__head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 18px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--hud-line);
  }

  &__square {
    flex: none;
    width: 9px;
    height: 9px;
    background: var(--hud-red);
  }

  &__title {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.06em;
    line-height: 1;
    color: var(--hud-white);
  }

  &__en {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.14em;
    color: var(--hud-sub);
  }

  &__count {
    margin-left: auto;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.1em;
    color: var(--hud-red);
  }

  &__body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;

    @media (min-width: 768px) {
      grid-template-columns: minmax(0, 1fr) 200px;
    }
  }

  &__field {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  &__label {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }

  &__input {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid var(--hud-line-2);
    border-radius: 0;
    background: transparent;
    color: var(--hud-text);
    font-family: var(--hud-font);
    font-size: 13.5px;
    outline: none;
    transition: border-color 0.2s ease;

    &::placeholder {
      color: var(--hud-sub);
      opacity: 0.7;
    }

    &:focus {
      border-color: var(--hud-red);
    }
  }

  &__textarea {
    resize: vertical;
    min-height: 92px;
    line-height: 1.6;
  }

  &__side {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-top: 2px;
  }

  &__tones {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  &__tone {
    width: 28px;
    height: 28px;
    border: 1px solid var(--hud-line-2);
    background: var(--tone);
    transition: border-color 0.2s ease, outline-color 0.2s ease;

    &:hover {
      border-color: var(--hud-sub);
    }

    &.is-active {
      border-color: var(--hud-red);
      outline: 2px solid var(--hud-red);
      outline-offset: 2px;
    }
  }

  &__error {
    margin: 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-red);
  }

  &__submit {
    align-self: flex-start;
    margin-top: auto;
    padding: 10px 20px;
    border: 1px solid var(--hud-red);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: #fff;
    background: var(--hud-red);
    transition: color 0.2s ease, background-color 0.2s ease;

    &:hover,
    &:focus-visible {
      outline: none;
      color: var(--hud-red);
      background: transparent;
    }
  }
}

@media (max-width: 767px) {
  .wall-tab__en,
  .composer__en {
    display: none;
  }

  .wall-note__content {
    font-size: 13.5px;
  }

  .wall-foot {
    font-size: 9px;
  }

  .composer__submit {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wall-tab,
  .wall-note,
  .composer__input,
  .composer__tone,
  .composer__submit {
    transition: none;
  }
}
</style>
