<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, ref } from 'vue';
import {
  getMyInfoOne,
  getMyInfoTwo,
  getCharacterList,
  getMbti,
  getGoalList,
  getTechnologyList,
  getProjectList,
  getCalendarData,
} from '@/data';
import EmptyState from '@/components/common/EmptyState.vue';

/**
 * about 数据由 site/my 在挂载后异步写入，必须用 computed 实时读取；
 * setup 时的一次性取值会拿到空快照，异步数据到位后空状态不会消失。
 */
const myInfoOne = computed(() => getMyInfoOne() ?? {});
const myInfoTwo = computed(() => getMyInfoTwo() ?? {});
const characterList = computed(() => getCharacterList() ?? []);
const mbti = computed(() => getMbti() ?? {});
const goalList = computed(() => getGoalList() ?? []);
const technologyList = computed(() => getTechnologyList() ?? []);
const projectList = computed(() => getProjectList() ?? {});

/* ---------------- 日历热力图 ---------------- */
const calendarData = computed(() => getCalendarData() ?? []);
const CELL = 11;
const GAP = 3;

/** 按周分组（列 = 一周） */
const weeks = computed(() => {
  const days = calendarData.value;
  const result: (typeof days)[] = [];
  let current: typeof days = [];
  days.forEach((day, i) => {
    const weekday = new Date(day.date).getDay();
    if (i === 0 && weekday !== 0) {
      // 补空位
      for (let k = 0; k < weekday; k++) current.push({ date: '', count: -1 });
    }
    current.push(day);
    if (weekday === 6 || i === days.length - 1) {
      result.push(current);
      current = [];
    }
  });
  return result;
});

const MONTH_LABELS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

function levelColor(count: number) {
  if (count < 0) return 'transparent';
  if (count === 0) return 'rgb(230 57 70 / 8%)';
  if (count <= 2) return 'rgb(230 57 70 / 28%)';
  if (count <= 4) return 'rgb(230 57 70 / 50%)';
  if (count <= 6) return 'rgb(230 57 70 / 72%)';
  return 'var(--hud-red)';
}

const totalContributions = computed(() => calendarData.value.reduce((s, d) => s + Math.max(0, d.count), 0));

/* ---------------- 项目 Tab ---------------- */
const activeProjectCate = ref('全部');
const filteredProjects = computed(() => {
  const items = projectList.value.items ?? [];
  return activeProjectCate.value === '全部' ? items : items.filter((p) => p.category === activeProjectCate.value);
});

const preview = ref<string>('');

useSection('site/my');
</script>

<template>
  <div class="my-page">
    <!-- 固定背景 -->
    <div class="my-bg" />

    <div class="container-page relative z-10 pb-16 pt-[120px]">
      <!-- 个人卡：HUD 取景框（网格底 + 四角角标 + 终端读数） -->
      <section class="info-card" v-reveal>
        <div
          class="info-card__cover"
          :class="{ 'info-card__cover--empty': !myInfoOne.bg }"
          :style="myInfoOne.bg ? { backgroundImage: `url(${myInfoOne.bg})` } : undefined"
        >
          <span class="info-card__ruler-id" aria-hidden="true">// IDENTITY_01</span>
        </div>
        <div class="info-card__main">
          <div class="info-card__head">
            <div class="info-card__avatar-wrap">
              <img
                :src="myInfoOne.avatar"
                :alt="`${myInfoOne.name || '站长'}的头像`"
                class="info-card__avatar"
              />
            </div>

            <div class="info-card__identity">
              <h1 class="text-2xl font-bold text-[var(--hud-white)]">{{ myInfoOne.name }}</h1>
              <p v-if="myInfoOne.signature" class="mt-1 text-sm text-[var(--hud-sub)]">{{ myInfoOne.signature }}</p>

              <div v-if="myInfoOne.tags?.length" class="mt-3 flex flex-wrap gap-2 max-md:justify-center">
                <span v-for="t in myInfoOne.tags" :key="t" class="hud-tag">
                  {{ t }}
                </span>
              </div>
            </div>

            <div v-if="myInfoOne.social?.length" class="info-card__social">
              <a
                v-for="s in myInfoOne.social"
                :key="s.name"
                :href="s.url"
                target="_blank"
                rel="noopener noreferrer"
                :title="s.name"
                :aria-label="s.name"
                class="social-btn"
              >
                <AppIcon :name="s.icon" :type="['github', 'gitee', 'qq', 'weixin', 'csdn', 'juejin'].includes(s.icon) ? 'brand' : 'solid'" />
              </a>
            </div>
          </div>

          <!-- 数据：横向数据条，不再是一组嵌套小卡片 -->
          <div v-if="myInfoTwo.stats?.length" class="stat-strip">
            <div v-for="(s, i) in myInfoTwo.stats" :key="s.label" class="stat-strip__item">
              <span class="stat-strip__idx" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
              <p class="stat-strip__val">{{ s.value }}<span>{{ s.suffix }}</span></p>
              <p class="stat-strip__label">{{ s.label }}</p>
            </div>
          </div>
        </div>
      </section>

      <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <!-- 左侧：关于我 + 写作日历（两列宽） -->
        <div class="flex flex-col gap-6 lg:col-span-2">
          <!-- 关于我 -->
          <section class="my-panel" v-reveal>
            <h2 class="my-panel__title"><AppIcon name="circle-user" class="text-[var(--hud-red)]" /> 关于我</h2>
            <div class="space-y-3 text-sm leading-relaxed text-[var(--hud-text)]">
              <p v-for="(p, i) in myInfoTwo.paragraphs" :key="i">{{ p }}</p>
            </div>
          </section>

          <!-- 日历 -->
          <section class="my-panel" v-reveal>
            <h2 class="my-panel__title">
              <AppIcon name="calendar-check" class="text-[var(--hud-red)]" /> 写作日历
              <span class="ml-2 text-xs font-normal text-[var(--hud-sub)]">过去一年共 {{ totalContributions }} 次记录</span>
            </h2>

            <div class="overflow-x-auto pb-2">
              <div class="inline-flex gap-[3px]">
                <div class="mr-1 flex flex-col justify-between py-0.5 text-[10px] text-[var(--hud-sub)]">
                  <span>一</span>
                  <span>三</span>
                  <span>五</span>
                  <span>日</span>
                </div>
                <div v-for="(week, wi) in weeks" :key="wi" class="flex flex-col" :style="{ gap: `${GAP}px` }">
                  <span
                    v-for="(day, di) in week"
                    :key="di"
                    class="hud-heat-cell"
                    :style="{
                      width: `${CELL}px`,
                      height: `${CELL}px`,
                      backgroundColor: levelColor(day.count),
                    }"
                    :title="day.date ? `${day.date} · ${Math.max(0, day.count)} 次` : ''"
                  />
                </div>
              </div>
            </div>

            <div class="mt-3 flex items-center justify-end gap-2 text-[10px] text-[var(--hud-sub)]">
              <span>少</span>
              <span v-for="l in [0, 2, 4, 6, 8]" :key="l" class="h-[11px] w-[11px] rounded-[2px]" :style="{ backgroundColor: levelColor(l) }" />
              <span>多</span>
            </div>

            <p class="mt-2 text-right text-[11px] text-[var(--hud-sub)]">月份刻度：{{ MONTH_LABELS.join(' / ') }}</p>
          </section>
        </div>

        <!-- 性格：右侧（拉伸至与左侧两块等高） -->
        <section class="my-panel character-panel" v-reveal>
          <h2 class="my-panel__title"><AppIcon name="brain" class="text-[var(--hud-red)]" /> 性格特征</h2>

          <div class="mb-4 flex items-center gap-4">
            <img :src="mbti.image" alt="MBTI" class="h-20 w-20 object-cover" />
            <div>
              <p class="text-xl font-bold text-[var(--hud-red)]">{{ mbti.type }}</p>
              <p class="text-xs font-medium text-[var(--hud-text)]">{{ mbti.title }}</p>
              <p class="mt-1 text-[11px] leading-relaxed text-[var(--hud-sub)]">{{ mbti.desc }}</p>
            </div>
          </div>

          <div class="character-bars">
            <EmptyState v-if="!characterList.length" compact text="暂无性格特征" hint="在后台完善性格数据" />
            <div v-for="c in characterList" :key="c.name">
              <div class="mb-1 flex items-center justify-between text-[12px]">
                <span class="text-[var(--hud-sub)]">{{ c.name }}</span>
                <span class="font-semibold" :style="{ color: c.color }">{{ c.value }}%</span>
              </div>
              <div class="h-1.5 overflow-hidden bg-[var(--hud-line)]">
                <div class="h-full transition-all duration-700" :style="{ width: `${c.value}%`, backgroundColor: c.color }" />
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- 目标 -->
      <section class="my-panel mt-6" v-reveal>
        <h2 class="my-panel__title"><AppIcon name="bullseye" class="text-[var(--hud-red)]" /> 我的目标</h2>
        <EmptyState v-if="!goalList.length" compact text="暂无目标" hint="在后台添加目标后展示" />
        <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div v-for="goal in goalList" :key="goal.id" class="goal-card">
            <div class="flex items-center justify-between">
              <p class="text-sm font-semibold text-[var(--hud-white)]">{{ goal.title }}</p>
              <span class="text-sm font-bold" :style="{ color: goal.color }">{{ goal.progress }}%</span>
            </div>
            <p class="mt-1 text-[12px] text-[var(--hud-sub)]">{{ goal.desc }}</p>
            <div class="mt-3 h-2 overflow-hidden bg-[var(--hud-line)]">
              <div class="h-full" :style="{ width: `${goal.progress}%`, backgroundColor: goal.color }" />
            </div>
          </div>
        </div>
      </section>

      <!-- 技术栈 -->
      <section class="my-panel mt-6" v-reveal>
        <h2 class="my-panel__title"><AppIcon name="layer-group" class="text-[var(--hud-red)]" /> 技术栈</h2>
        <EmptyState v-if="!technologyList.length" compact text="暂无技术栈" hint="在后台完善技术栈信息" />
        <div v-else class="tech-cloud">
          <div v-for="t in technologyList" :key="t.name" class="tech-item" :title="t.name">
            <AppIcon :name="t.icon" :type="['wind', 'database', 'server'].includes(t.icon) ? 'solid' : 'brand'" />
            <span>{{ t.name }}</span>
          </div>
        </div>
      </section>

      <!-- 项目 -->
      <section class="my-panel mt-6" v-reveal>
        <h2 class="my-panel__title"><AppIcon name="diagram-project" class="text-[var(--hud-red)]" /> 项目作品</h2>

        <div class="mb-5 flex flex-wrap gap-2">
          <button
            v-for="c in projectList.categories"
            :key="c"
            class="proj-chip"
            :class="{ 'proj-chip--active': activeProjectCate === c }"
            @click="activeProjectCate = c"
          >
            {{ c }}
          </button>
        </div>

        <EmptyState v-if="!filteredProjects.length" compact text="暂无项目作品" hint="在后台添加项目后展示" />
        <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <article v-for="p in filteredProjects" :key="p.id" class="proj-card">
            <button class="proj-card__img-wrap" @click="preview = p.cover">
              <img :src="p.cover" :alt="p.name" loading="lazy" class="proj-card__img" />
            </button>
            <div class="p-4">
              <p class="text-sm font-bold text-[var(--hud-white)]">{{ p.name }}</p>
              <p class="mt-1 text-[12px] text-[var(--hud-sub)]">{{ p.desc }}</p>
              <div class="mt-3 flex flex-wrap gap-1.5">
                <span v-for="t in p.tags" :key="t" class="hud-tag hud-tag--sm">{{ t }}</span>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>

    <!-- 图片预览 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="preview" class="fixed inset-0 z-[600] flex items-center justify-center bg-black/85 p-6" @click="preview = ''">
          <img :src="preview" alt="" class="max-h-[86vh] max-w-[92vw] object-contain" />
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
.my-page {
  position: relative;
  min-height: 100vh;
}

.my-bg {
  position: fixed;
  inset: 0;
  background-image: url('@/assets/image/bg.png');
  background-size: cover;
  background-position: center;
  opacity: 0.16;
  pointer-events: none;
  z-index: 0;
}

.info-card {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);

  /* 顶部红色刻度标尺 */
  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    z-index: 3;
    height: 3px;
    background: repeating-linear-gradient(to right, var(--hud-red) 0 12px, transparent 12px 18px);
  }

  /* 四角红色 L 角标：与全站 hud-frame 同款语言，覆盖在封面之上 */
  &::after {
    content: '';
    position: absolute;
    z-index: 4;
    inset: 5px;
    pointer-events: none;
    background:
      linear-gradient(var(--hud-red), var(--hud-red)) top left / 10px 2px no-repeat,
      linear-gradient(var(--hud-red), var(--hud-red)) top left / 2px 10px no-repeat,
      linear-gradient(var(--hud-red), var(--hud-red)) top right / 10px 2px no-repeat,
      linear-gradient(var(--hud-red), var(--hud-red)) top right / 2px 10px no-repeat,
      linear-gradient(var(--hud-red), var(--hud-red)) bottom left / 10px 2px no-repeat,
      linear-gradient(var(--hud-red), var(--hud-red)) bottom left / 2px 10px no-repeat,
      linear-gradient(var(--hud-red), var(--hud-red)) bottom right / 10px 2px no-repeat,
      linear-gradient(var(--hud-red), var(--hud-red)) bottom right / 2px 10px no-repeat;
  }

  &__cover {
    position: relative;
    height: 148px;
    background-size: cover;
    background-position: center;
    background-color: var(--hud-panel-2);

    /* 后台未配封面时落回 HUD 网格底，不留一块死白/死黑 */
    &--empty {
      background-image:
        linear-gradient(to right, var(--hud-grid) 1px, transparent 1px),
        linear-gradient(to bottom, var(--hud-grid) 1px, transparent 1px);
      background-size: 14px 14px;
    }
  }

  /* 封面终端读数：硬边小标签，压在封面左上，呼应侧栏 // PROFILE_01 */
  &__ruler-id {
    position: absolute;
    top: 14px;
    left: 16px;
    z-index: 2;
    padding: 3px 7px;
    border: 1px solid var(--hud-red);
    background: var(--hud-panel);
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.08em;
    line-height: 1.2;
    color: var(--hud-red);
    font-variant-numeric: tabular-nums;
  }

  &__main {
    padding: 0 24px;
  }

  /* 头像压住封面，身份信息与社交图标同一行左右分列，不再整块竖着居中 */
  &__head {
    display: flex;
    align-items: flex-end;
    gap: 20px;
    padding-bottom: 20px;

    @media (max-width: 767px) {
      flex-direction: column;
      align-items: center;
      gap: 0;
      padding-bottom: 16px;
    }
  }

  &__avatar-wrap {
    position: relative;
    flex-shrink: 0;
    margin-top: -40px;

    /* 右下红角标，与侧栏作者头像同一语言 */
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
    width: 96px;
    height: 96px;
    object-fit: cover;
    border: 1px solid var(--hud-red);
    background: var(--hud-panel-2);
  }

  &__identity {
    min-width: 0;
    flex: 1;
    padding-bottom: 2px;

    @media (max-width: 767px) {
      margin-top: 14px;
      text-align: center;
    }
  }

  &__social {
    display: flex;
    flex-shrink: 0;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    padding-bottom: 4px;

    @media (max-width: 767px) {
      margin-top: 14px;
      justify-content: center;
    }
  }
}

.social-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--hud-line);
  font-size: 15px;
  color: var(--hud-sub) !important;
  background: transparent;
  transition: border-color 0.2s ease, color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
    color: var(--hud-red) !important;
  }

  /* 键盘焦点：与 hover 同款硬边反馈，不用 outline 破坏方角 */
  &:focus-visible {
    border-color: var(--hud-red);
    color: var(--hud-red) !important;
    outline: 1px solid var(--hud-red);
    outline-offset: 2px;
  }
}

/*
 * 个人数据条。
 * 原来是 4 个淡蓝色圆角小方块，嵌在已经是卡片（还带阴影）的个人卡里，
 * 卡片里再套卡片是典型的层级噪音；这里只留一条顶线和四段分隔。
 */
.stat-strip {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-top: 1px solid var(--hud-line);

  @media (min-width: 640px) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  &__item {
    position: relative;
    padding: 16px 12px 18px;
    text-align: center;

    &:not(:first-child)::before {
      content: '';
      position: absolute;
      top: 20px;
      bottom: 22px;
      left: 0;
      width: 1px;
      background-color: var(--hud-line);
    }
  }

  @media (max-width: 639px) {
    &__item:nth-child(odd)::before {
      display: none;
    }

    &__item:nth-child(n + 3) {
      border-top: 1px solid var(--hud-line);
    }
  }

  &__val {
    font-size: 22px;
    font-weight: 700;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    color: var(--hud-red);

    span {
      margin-left: 2px;
      font-size: 11px;
      font-weight: 400;
    }
  }

  /* 序号读数：压在格子左上角，终端编号语言 */
  &__idx {
    position: absolute;
    top: 6px;
    left: 8px;
    font-size: 9px;
    line-height: 1;
    color: var(--hud-sub);
    opacity: 0.55;
    font-variant-numeric: tabular-nums;
  }

  &__label {
    margin-top: 4px;
    font-size: 11px;
    color: var(--hud-sub);
  }
}

.my-panel {
  padding: 22px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);

  /* 性格面板在 lg 下拉伸至与左侧「关于我+写作日历」整列等高 */
  &.character-panel {
    display: flex;
    flex-direction: column;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--hud-line);
    font-size: 15px;
    font-weight: 700;
    color: var(--hud-white);
  }
}

/* 性格条：桌面端占满性格面板剩余高度，纵向均匀分布，与左侧两卡上下齐平 */
.character-bars {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
}

.goal-card {
  padding: 16px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel-2);
}

/* 技术栈：HUD 网格列表，硬边方块 + 红色图标，静止无浮动 */
.tech-cloud {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 8px;
}

.tech-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--hud-line);
  border-radius: 0;
  font-size: 12.5px;
  color: var(--hud-text);
  background-color: var(--hud-panel);
  transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease, transform 0.2s ease;

  /* 图标用主红，文字保持常规色，避免满屏红 */
  > svg {
    flex: none;
    color: var(--hud-red);
  }

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* HUD 规范：hover 只提亮边框/文字 + 轻微放大，无发光阴影 */
  &:hover {
    border-color: var(--hud-red);
    background-color: var(--hud-panel-2);
    color: var(--hud-red);
    transform: scale(1.04);
  }
}

@media (prefers-reduced-motion: reduce) {
  .tech-item {
    transition: none;

    &:hover {
      transform: none;
    }
  }
}

.proj-chip {
  padding: 6px 15px;
  font-size: 12.5px;
  color: var(--hud-sub);
  border: 1px solid var(--hud-line);
  background: transparent;
  transition: border-color 0.2s ease, color 0.2s ease, background-color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
    color: var(--hud-red);
  }

  &--active {
    color: #fff;
    background-color: var(--hud-red);
    border-color: var(--hud-red);
  }
}

.proj-card {
  overflow: hidden;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);

  &:hover {
    border-color: var(--hud-red);
  }

  &__img-wrap {
    display: block;
    width: 100%;
    height: 150px;
    overflow: hidden;
  }

  &__img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.55s;
  }
}

/* HUD 方标签：1px 硬边、无圆角，替代 Tailwind 胶囊 */
.hud-tag {
  display: inline-block;
  padding: 4px 9px;
  border: 1px solid var(--hud-line);
  font-size: 12px;
  line-height: 1.4;
  color: var(--hud-red);

  &--sm {
    padding: 2px 7px;
    font-size: 10.5px;
  }
}

/* 热力图格子：方块无圆角，hover 提亮而非位移 */
.hud-heat-cell {
  border-radius: 0;
  transition: outline-color 0.15s ease;
  outline: 1px solid transparent;

  &:hover {
    outline-color: var(--hud-red);
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
