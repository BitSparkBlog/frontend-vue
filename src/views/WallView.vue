<script setup lang="ts">
import { computed, ref } from 'vue';
import { wallList as seedWalls, wallColors } from '@/mock';
import { getRelativeTimeLabel } from '@/utils/dayFormat';
import MasonryGrid from '@/components/common/MasonryGrid.vue';
import FaIcon from '@/components/common/FaIcon.vue';

/** 本地新增留言 */
const localWalls = ref(JSON.parse(localStorage.getItem('wall_data') || '[]'));
const walls = computed(() => [...localWalls.value, ...seedWalls]);

/** 分类 tab */
const tabs = ['全部', '最新', '随机', '热门'];
const activeTab = ref('全部');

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

/** 稳定随机旋转 */
function rotation(id: number) {
  const r = ((Math.sin(id * 12.9898) * 43758.5453) % 1) * 6 - 3;
  return `${r.toFixed(2)}deg`;
}

/* ---------------- 新增 ---------------- */
const modalOpen = ref(false);
const form = ref({ name: '', content: '', color: 0 });

function submit() {
  if (!form.value.name.trim() || !form.value.content.trim()) {
    alert('昵称和内容不能为空');
    return;
  }
  const item = {
    id: Date.now(),
    name: form.value.name,
    content: form.value.content,
    color: form.value.color,
    avatar: `https://picsum.photos/seed/guest-${Date.now()}/100/100`,
    createTime: new Date().toISOString().slice(0, 19).replace('T', ' '),
    address: '来自当前设备',
  };
  localWalls.value = [item, ...localWalls.value];
  localStorage.setItem('wall_data', JSON.stringify(localWalls.value));
  form.value = { name: '', content: '', color: 0 };
  modalOpen.value = false;
  activeTab.value = '全部';
}
</script>

<template>
  <div>
    <!-- 标题 -->
    <header class="wall-hero">
      <h1 class="wall-hero__title">留言墙</h1>
      <p class="wall-hero__subtitle">留下你想说的话，让这里多一点温度</p>

      <div class="wall-hero__dots">
        <span v-for="i in 6" :key="i" />
      </div>
    </header>

    <div class="container-page">
      <div class="page-content page-content--wide">
        <!-- Tab -->
        <div class="mb-8 flex flex-wrap justify-center gap-2">
          <button
            v-for="tab in tabs"
            :key="tab"
            class="wall-tab"
            :class="{ 'wall-tab--active': activeTab === tab }"
            @click="activeTab = tab"
          >
            {{ tab }}
          </button>
        </div>

        <!-- 留言卡片 -->
        <MasonryGrid class="wall-notes" :cols="{ xs: 1, sm: 2, md: 3, lg: 4 }" :gap="20">
          <div
            v-for="(item, index) in displayWalls"
            :key="item.id"
            v-reveal="{ delay: (index % 8) * 60 }"
            class="wall-note animate-fade-in-up"
            :style="{
              backgroundColor: wallColors[item.color % wallColors.length],
              transform: `rotate(${rotation(item.id)})`,
            }"
          >
            <!-- 图钉 -->
            <span class="wall-note__pin" />
            <!-- 纸张噪点 -->
            <span class="wall-paper-texture" />

            <p class="wall-note__content">{{ item.content }}</p>

            <div class="wall-note__foot">
              <img :src="item.avatar" alt="" class="h-7 w-7 object-cover" />
              <span class="truncate text-xs font-medium">{{ item.name }}</span>
              <span class="ml-auto shrink-0 text-[10px] opacity-70">{{ getRelativeTimeLabel(item.createTime) }}</span>
            </div>
          </div>
        </MasonryGrid>
      </div>
    </div>

    <!-- 新增按钮 -->
    <button class="wall-add" title="写留言" @click="modalOpen = true">
      <FaIcon name="plus" />
    </button>

    <!-- 弹窗 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="modalOpen" class="fixed inset-0 z-[500] flex items-center justify-center bg-black/45 p-4" @click.self="modalOpen = false">
          <div class="w-full max-w-md border border-[var(--hud-line)] bg-[var(--hud-panel)] p-6  ">
            <h3 class="mb-4 flex items-center gap-2 text-lg font-bold text-[var(--hud-white)]">
              <FaIcon name="thumbtack" class="text-[var(--hud-red)]" /> 写一条留言
            </h3>

            <div class="flex flex-col gap-3">
              <input v-model="form.name" class="wall-input" placeholder="你的昵称 *" />
              <textarea v-model="form.content" rows="4" class="wall-input resize-none" placeholder="想说的话…" />

              <div class="flex items-center gap-2">
                <span class="text-xs text-[var(--hud-sub)]">便签颜色</span>
                <button
                  v-for="(c, i) in wallColors"
                  :key="i"
                  class="h-7 w-7 border-2 transition-transform"
                  :class="form.color === i ? 'scale-110 border-[var(--hud-red)]' : 'border-transparent'"
                  :style="{ backgroundColor: c.replace('4d', 'ff') }"
                  @click="form.color = i"
                />
              </div>
            </div>

            <div class="mt-5 flex justify-end gap-3">
              <button class="border border-[var(--hud-line)] px-5 py-2 text-sm text-[var(--hud-sub)] " @click="modalOpen = false">
                取消
              </button>
              <button class="bg-[var(--hud-red)] px-5 py-2 text-sm text-white" @click="submit">张贴</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
.wall-hero {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: clamp(4.75rem, 9vw, 6.5rem) 1rem clamp(2.25rem, 4vw, 3rem);
  text-align: center;
  border-bottom: 1px solid var(--hud-line);
  background: var(--hud-panel);

  /* HUD 网格底 + 顶部红色刻度标尺，与 PageHeroHeader 同源 */
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, var(--hud-grid) 1px, transparent 1px),
      linear-gradient(to bottom, var(--hud-grid) 1px, transparent 1px);
    background-size: 14px 14px;
    pointer-events: none;
  }

  &::after {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: 3px;
    background: repeating-linear-gradient(to right, var(--hud-red) 0 12px, transparent 12px 18px);
  }

  &__title {
    position: relative;
    z-index: 1;
    font-size: clamp(1.95rem, 1.35rem + 2.1vw, 3rem);
    font-weight: 700;
    line-height: 1.22;
    color: var(--hud-white);
    font-family: var(--hud-font);

    &::before,
    &::after {
      color: var(--hud-red);
      font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
    }
    &::before {
      content: '[ ';
    }
    &::after {
      content: ' ]';
    }
  }

  &__subtitle {
    position: relative;
    z-index: 1;
    margin-top: 0.9rem;
    font-size: 0.95rem;
    line-height: 1.75;
    color: var(--hud-sub);
  }

  /* HUD 静态刻度点，替代浮动光点 */
  &__dots {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 1;
    display: flex;
    justify-content: center;
    gap: 6px;
    pointer-events: none;

    span {
      width: 8px;
      height: 3px;
      background-color: var(--hud-red);
      opacity: 0.5;
    }
  }
}

.wall-tab {
  padding: 7px 20px;
  border-radius: 0;
  font-size: 13.5px;
  color: var(--hud-sub);
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  transition: all 0.25s;

  &:hover {
    border-color: var(--hud-red);
    color: var(--hud-red);
  }

  &--active {
    color: #fff;
    background-color: var(--hud-red);
    border-color: var(--hud-red);
  }

  .dark & {
    color: var(--hud-sub);
    background-color: var(--hud-panel);
    border-color: var(--hud-line);

    &--active {
      color: #fff;
    }
  }
}

/*
 * 便签带 ±3deg 随机旋转，移动端版心贴边后，旋转出来的角会溢出屏幕约 6px
 * 并撑出横向滚动条。用 clip 只裁掉这点溢出：它不像 hidden 那样把纵向
 * 也变成滚动容器，便签的纵向阴影和悬浮位移不受影响。
 */
.wall-notes {
  overflow-x: clip;
}

.wall-note {
  position: relative;
  padding: 20px 18px 14px;
  border: 1px solid rgb(0 0 0 / 14%);
  transition: border-color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
    z-index: 3;
  }

  &__pin {
    position: absolute;
    top: 7px;
    left: 50%;
    width: 11px;
    height: 11px;
    transform: translateX(-50%);
    background: var(--hud-red);
  }

  &__content {
    font-size: 15px;
    line-height: 1.75;
    color: var(--hud-text);
    word-break: break-word;
  }

  &__foot {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
    padding-top: 10px;
    border-top: 1px dashed rgb(0 0 0 / 12%);
    color: var(--hud-sub);
  }
}

.wall-paper-texture {
  position: absolute;
  inset: 0;
  border-radius: 0;
  pointer-events: none;
  opacity: 0.5;
  background-image: radial-gradient(rgb(0 0 0 / 5%) 0.5px, transparent 0.5px);
  background-size: 4px 4px;
}

.wall-add {
  position: fixed;
  right: 26px;
  bottom: 150px;
  z-index: 88;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 50px;
  height: 50px;
  border: 1px solid var(--hud-red);
  font-size: 18px;
  color: #fff;
  background: var(--hud-red);
  transition: color 0.2s ease, background-color 0.2s ease;

  &:hover {
    color: var(--hud-red);
    background: var(--hud-panel);
  }
}

.wall-input {
  width: 100%;
  padding: 9px 12px;
  border-radius: 0;
  border: 1px solid var(--hud-line);
  font-size: 13.5px;
  outline: none;
  background-color: transparent;
  color: inherit;
  transition: border-color 0.2s;

  &:focus {
    border-color: var(--hud-red);
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.22s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
