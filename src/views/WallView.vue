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

/* ---------------- 新增 ---------------- */
const modalOpen = ref(false);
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
  modalOpen.value = false;
  activeTab.value = '全部';
}

function openModal() {
  formError.value = '';
  modalOpen.value = true;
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

    <!-- 新增按钮 -->
    <button class="wall-add" title="写留言" aria-label="写留言" @click="openModal">
      <AppIcon name="plus" :size="20" />
    </button>

    <!-- 弹窗 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="modalOpen" class="modal" @click.self="modalOpen = false">
          <div class="modal__panel" role="dialog" aria-modal="true" aria-label="写一条留言">
            <header class="modal__bar">
              <span class="modal__id">// NEW_NOTE</span>
              <button class="modal__close" aria-label="关闭" @click="modalOpen = false">
                <AppIcon name="xmark" :size="14" />
              </button>
            </header>

            <h3 class="modal__title">写一条留言</h3>

            <div class="modal__fields">
              <label class="modal__field">
                <span class="modal__label">NICKNAME / 昵称 *</span>
                <input v-model="form.name" class="modal__input" placeholder="你的昵称" @input="formError = ''" />
              </label>
              <label class="modal__field">
                <span class="modal__label">MESSAGE / 留言内容 *</span>
                <textarea v-model="form.content" rows="4" class="modal__input modal__textarea" placeholder="想说的话…" @input="formError = ''" />
              </label>

              <div class="modal__field">
                <span class="modal__label">TONE / 便签标记</span>
                <div class="modal__tones">
                  <button
                    v-for="(c, i) in toneColors"
                    :key="i"
                    class="modal__tone"
                    :class="{ 'is-active': form.color === i }"
                    :style="{ '--tone': c }"
                    :aria-label="`标记颜色 ${i + 1}`"
                    :aria-pressed="form.color === i"
                    @click="form.color = i"
                  />
                </div>
              </div>

              <p v-if="formError" class="modal__error" role="alert">[ ! ] {{ formError }}</p>
            </div>

            <div class="modal__actions">
              <button class="modal__btn modal__btn--ghost" @click="modalOpen = false">取消</button>
              <button class="modal__btn modal__btn--primary" @click="submit">[ 张贴 ]</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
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

/* 悬浮新增按钮：HUD 红方块，与右下角快捷操作保持同一套语言 */
.wall-add {
  position: fixed;
  right: 26px;
  bottom: 150px;
  z-index: 88;
  display: flex;
  width: 50px;
  height: 50px;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--hud-red);
  color: #fff;
  background: var(--hud-red);
  transition: color 0.2s ease, background-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    color: var(--hud-red);
    background: var(--hud-panel);
  }
}

/* 弹窗：HUD 终端窗口 */
.modal {
  position: fixed;
  z-index: 500;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgb(0 0 0 / 55%);

  &__panel {
    width: 100%;
    max-width: 440px;
    border: 1px solid var(--hud-line-2);
    background: var(--hud-panel);
    font-family: var(--hud-font);
  }

  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 1px solid var(--hud-line);
  }

  &__id {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.1em;
    color: var(--hud-red);
  }

  &__close {
    display: inline-flex;
    width: 28px;
    height: 28px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-line-2);
    color: var(--hud-sub);
    transition: border-color 0.2s ease, color 0.2s ease;

    &:hover,
    &:focus-visible {
      outline: none;
      border-color: var(--hud-red);
      color: var(--hud-red);
    }
  }

  &__title {
    margin: 0;
    padding: 18px 18px 0;
    font-size: 17px;
    font-weight: 700;
    color: var(--hud-white);
  }

  &__fields {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 18px;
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
    resize: none;
    line-height: 1.6;
  }

  &__tones {
    display: flex;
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

  &__actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    padding: 14px 18px 18px;
    border-top: 1px solid var(--hud-line);
  }

  &__btn {
    padding: 8px 18px;
    border: 1px solid var(--hud-line-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 12px;
    letter-spacing: 0.06em;
    transition: border-color 0.2s ease, color 0.2s ease, background-color 0.2s ease;

    &--ghost {
      color: var(--hud-sub);

      &:hover,
      &:focus-visible {
        outline: none;
        border-color: var(--hud-sub);
        color: var(--hud-text);
      }
    }

    &--primary {
      border-color: var(--hud-red);
      color: #fff;
      background: var(--hud-red);

      &:hover,
      &:focus-visible {
        outline: none;
        color: var(--hud-red);
        background: transparent;
      }
    }
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 767px) {
  .wall-tab__en {
    display: none;
  }

  .wall-note__content {
    font-size: 13.5px;
  }

  .wall-foot {
    font-size: 9px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wall-tab,
  .wall-note,
  .wall-add,
  .modal__close,
  .modal__input,
  .modal__tone,
  .modal__btn,
  .fade-enter-active,
  .fade-leave-active {
    transition: none;
  }
}
</style>
