<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, onMounted, ref } from 'vue';
import { wallList as seedWalls } from '@/data';
import { useVisitor } from '@/composables/useVisitor';
import { useAdminAuth } from '@/composables/useAdminAuth';
import { getRelativeTimeLabel } from '@/utils/dayFormat';
import { submitWallRequest } from '@/api/site';
import { fetchCaptcha } from '@/api/auth';
import { loadSection } from '@/stores/siteState';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import EmptyState from '@/components/common/EmptyState.vue';

const pad = (n: number) => String(n).padStart(2, '0');

const walls = computed(() => seedWalls);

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

/* ---------------- 发布留言 ---------------- */
/** 昵称与头像由当前身份自动带出并锁定，表单只需填写内容 */
const form = ref({ content: '' });
const formError = ref('');
const submitting = ref(false);
const submitNotice = ref('');
const captcha = ref('');
const captchaId = ref('');
const captchaImage = ref('');
const { profile: visitor, openGate, ensure } = useVisitor();
const { currentUser } = useAdminAuth();

/** 图片验证码：复用后台登录同一套接口，一次性使用 */
async function refreshCaptcha() {
  try {
    const data = await fetchCaptcha();
    captchaId.value = data.id;
    captchaImage.value = data.image;
  } catch {
    formError.value = '验证码加载失败';
  }
  captcha.value = '';
}

interface PosterIdentity {
  name: string;
  avatar: string;
  kind: 'visitor' | 'admin';
}

/** 访客档案优先；管理员登录态下直接展示 bitspark:auth 里的管理员信息 */
const identity = computed<PosterIdentity | null>(() => {
  // 管理员与访客共用身份槽，管理员身份优先，避免残留访客档案覆盖
  const admin = currentUser.value;
  if (admin) {
    return { name: admin.nickname || admin.username, avatar: admin.avatar || '', kind: 'admin' };
  }
  if (visitor.value) {
    return { name: visitor.value.nickname, avatar: visitor.value.avatar || '', kind: 'visitor' };
  }
  return null;
});

/** 进入页面主动恢复身份：已有身份跳过，无身份才弹登记弹窗 */
onMounted(() => {
  if (!identity.value) void ensure();
  void refreshCaptcha();
});

async function submit() {
  if (!identity.value) {
    formError.value = '请先登记访客身份';
    openGate();
    return;
  }
  if (!form.value.content.trim()) {
    formError.value = '留言内容不能为空';
    return;
  }
  if (!captcha.value.trim()) {
    formError.value = '请输入验证码';
    return;
  }
  submitting.value = true;
  formError.value = '';
  submitNotice.value = '';
  try {
    const result = await submitWallRequest({
      name: identity.value.name,
      content: form.value.content.trim(),
      avatar: identity.value.avatar || undefined,
      captchaId: captchaId.value,
      captcha: captcha.value.trim(),
    });
    form.value.content = '';
    activeTab.value = '全部';
    if (result.status === 'approved') {
      submitNotice.value = '[ OK ] 留言已发布';
      await loadSection('site', 'wall');
    } else if (result.status === 'pending') {
      submitNotice.value = '[ OK ] 留言已提交，审核通过后将显示';
    } else {
      submitNotice.value = '[ ! ] 内容未通过检测，请检查后重试';
    }
  } catch (error) {
    formError.value = error instanceof Error ? error.message : '提交失败';
  } finally {
    submitting.value = false;
    // 验证码一次性使用：无论提交成功失败都换一张
    void refreshCaptcha();
  }
}

useSection('site/wall');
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
            <div class="composer__main">
              <div class="composer__identity">
                <span class="composer__label">IDENTITY / {{ identity?.kind === 'admin' ? '管理员' : '访客身份' }}</span>
                <template v-if="identity">
                  <img
                    v-if="identity.avatar"
                    :src="identity.avatar"
                    alt="当前身份头像"
                    class="composer__identity-avatar"
                  />
                  <span v-else class="composer__identity-avatar composer__identity-avatar--text">
                    {{ identity.name.slice(0, 1).toUpperCase() }}
                  </span>
                  <span class="composer__identity-name">{{ identity.name }}</span>
                  <button
                    v-if="identity.kind === 'visitor'"
                    type="button"
                    class="composer__identity-change"
                    @click="openGate"
                  >
                    [ 更换身份 ]
                  </button>
                </template>
                <button v-else type="button" class="composer__identity-change" @click="openGate">
                  [ 未登记 · 点击登记身份 ]
                </button>
              </div>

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

              <div class="composer__field">
                <span class="composer__label">VERIFY / 验证码 *</span>
                <div class="composer__captcha">
                  <input
                    v-model="captcha"
                    class="composer__input"
                    type="text"
                    autocomplete="off"
                    maxlength="4"
                    placeholder="输入图片验证码"
                    @input="formError = ''"
                    @keyup.enter="submit"
                  />
                  <button
                    type="button"
                    class="composer__captcha-img"
                    title="点击刷新验证码"
                    :disabled="!captchaImage"
                    @click="refreshCaptcha"
                  >
                    <img v-if="captchaImage" :src="captchaImage" alt="图片验证码" />
                  </button>
                </div>
              </div>
            </div>

            <div class="composer__side">
              <p v-if="formError" class="composer__error" role="alert">[ ! ] {{ formError }}</p>
              <p v-if="submitNotice" class="composer__notice" role="status">{{ submitNotice }}</p>

              <button class="composer__submit" :disabled="submitting" @click="submit">
                {{ submitting ? '[ 提交中… ]' : '[ 张贴留言 ]' }}
              </button>
            </div>
          </div>
        </section>

        <!-- 留言卡片：统一 HUD 面板 + 左侧主题红竖条 + 终端编号 -->
        <EmptyState v-if="!displayWalls.length" text="暂无留言" hint="在上方发布第一条留言" />
        <div v-else class="wall-notes">
          <div
            v-for="(item, index) in displayWalls"
            :key="item.id"
            v-reveal="{ delay: (index % 8) * 50 }"
            class="wall-note"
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
        </div>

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

/* 留言网格：统一 26px 间距，桌面一行 2 个，仅超窄屏降为单列 */
.wall-notes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 26px;
  overflow-x: clip;

  @media (max-width: 479px) {
    grid-template-columns: repeat(1, minmax(0, 1fr));
  }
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
    background: var(--hud-red);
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

  &__main {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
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

  &__captcha {
    display: flex;
    gap: 8px;

    .composer__input {
      flex: 1;
      min-width: 0;
    }
  }

  &__captcha-img {
    flex: 0 0 132px;
    width: 132px;
    height: 42px;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--hud-line-2);
    background: var(--hud-panel);
    cursor: pointer;

    img {
      display: block;
      width: 100%;
      height: 100%;
      padding: 0;
      border: 0;
      object-fit: cover;
    }

    &:hover,
    &:focus-visible {
      border-color: var(--hud-red);
      outline: none;
    }

    &:disabled {
      cursor: not-allowed;
    }
  }

  &__side {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-top: 2px;
  }

  &__identity {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border: 1px solid var(--hud-line-2);
    background: var(--hud-panel-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);

    img {
      flex: none;
      width: 30px;
      height: 30px;
      padding: 2px;
      border: 1px solid var(--hud-line);
      object-fit: cover;
      background: var(--hud-panel);
    }
  }

  /* 身份无头像时回退首字母，与后台顶栏一致 */
  &__identity-avatar--text {
    display: inline-flex;
    flex: none;
    width: 30px;
    height: 30px;
    align-items: center;
    justify-content: center;
    padding: 2px;
    border: 1px solid var(--hud-line);
    background: var(--hud-red);
    color: #fff;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 12px;
    font-weight: 700;
  }

  &__identity-name {
    font-family: var(--hud-font);
    font-size: 13px;
    font-weight: 600;
    color: var(--hud-white);
  }

  &__identity-change {
    margin-left: auto;
    padding: 2px 4px;
    border: 1px solid var(--hud-line);
    font-family: inherit;
    font-size: 10px;
    color: var(--hud-sub);
    cursor: pointer;

    &:hover,
    &:focus-visible {
      border-color: var(--hud-red);
      color: var(--hud-red);
      outline: none;
    }

    &:focus-visible {
      outline: 1px solid var(--hud-red);
      outline-offset: 2px;
    }
  }

  &__error {
    margin: 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-red);
  }

  &__notice {
    margin: 0;
    padding: 5px 8px;
    border: 1px solid var(--hud-red);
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
  .composer__submit {
    transition: none;
  }
}
</style>
