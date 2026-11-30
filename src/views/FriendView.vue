<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, ref } from 'vue';
import { friendList, webConfig } from '@/data';
import { submitLinkRequest } from '@/api/site';
import { loadSection } from '@/stores/siteState';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import { copyText } from '@/utils';

const pad = (n: number) => String(n).padStart(2, '0');

/* ---------------- 站点信息复制：全部来自后台「网站设置 / 品牌标识」 ---------------- */
const absoluteUrl = (value: string) => {
  if (!value) return '';
  try {
    return new URL(value, window.location.origin).href;
  } catch {
    return value;
  }
};

interface SiteInfoField {
  label: string;
  en: string;
  value: string;
  /** 品牌标识预览图；空值表示后台未上传，不做虚拟兜底 */
  image?: string;
  /** 浅色标识用亮底、深色标识用暗底，固定色以便两种素材都能辨识 */
  tone?: 'light' | 'dark';
}

const siteInfo = computed<SiteInfoField[]>(() => [
  { label: '站点名称', en: 'SITE_NAME', value: webConfig.title || '' },
  { label: '站点描述', en: 'SITE_DESC', value: webConfig.subtitle || '' },
  { label: '站点地址', en: 'SITE_URL', value: webConfig.siteUrl || '' },
  {
    label: '浅色 Logo',
    en: 'LOGO_LIGHT',
    value: absoluteUrl(webConfig.logo || ''),
    image: absoluteUrl(webConfig.logo || ''),
    tone: 'light',
  },
  {
    label: '深色 Logo',
    en: 'LOGO_DARK',
    value: absoluteUrl(webConfig.logoDark || ''),
    image: absoluteUrl(webConfig.logoDark || ''),
    tone: 'dark',
  },
]);

const copiedIndex = ref(-1);
async function copy(value: string, index: number) {
  const ok = await copyText(value);
  if (ok) {
    copiedIndex.value = index;
    setTimeout(() => (copiedIndex.value = -1), 1500);
  }
}

/* ---------------- 申请友链 ---------------- */
const modalOpen = ref(false);
const form = ref({ name: '', url: '', avatar: '', description: '', email: '' });
const formError = ref('');
const applyNotice = ref('');
const submitting = ref(false);

const formFields = [
  { key: 'name', label: 'SITE_NAME / 站点名称 *', placeholder: '你的站点名称' },
  { key: 'url', label: 'SITE_URL / 站点地址 *', placeholder: 'https://example.com' },
  { key: 'avatar', label: 'AVATAR_URL / 头像地址', placeholder: 'https://example.com/avatar.png' },
  { key: 'description', label: 'DESCRIPTION / 站点描述', placeholder: '一句话介绍你的站点' },
  { key: 'email', label: 'EMAIL / 联系邮箱', placeholder: 'you@example.com' },
] as const;

function closeModal() {
  modalOpen.value = false;
  formError.value = '';
}

async function submit() {
  if (!form.value.name.trim() || !form.value.url.trim()) {
    formError.value = '站点名称与地址不能为空';
    return;
  }
  submitting.value = true;
  formError.value = '';
  try {
    const result = await submitLinkRequest({
      name: form.value.name.trim(),
      url: form.value.url.trim(),
      avatar: form.value.avatar.trim(),
      description: form.value.description.trim(),
      email: form.value.email.trim(),
    });
    modalOpen.value = false;
    form.value = { name: '', url: '', avatar: '', description: '', email: '' };
    applyNotice.value = result.status === 'pending'
      ? '[ OK ] 申请已提交，审核通过后将展示'
      : result.status === 'spam'
        ? '[ ! ] 内容未通过检测，请检查后重试'
        : '[ OK ] 友链已发布';
    if (result.status === 'approved') await loadSection('site', 'friend');
    setTimeout(() => (applyNotice.value = ''), 4000);
  } catch (error) {
    formError.value = error instanceof Error ? error.message : '提交失败';
  } finally {
    submitting.value = false;
  }
}

useSection('site/friend');
</script>

<template>
  <div>
    <PageHeroHeader title="友情链接" subtitle="与一群有趣的人同行">
      <template #extra>
        <p class="friend-hero__count">
          <span class="friend-hero__id">// FRIEND_INDEX</span>
          [ {{ pad(friendList.length) }} LINKS ]
        </p>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--wide">
        <!-- 本站信息：HUD 面板 + 编号字段 + 方块复制按钮 -->
        <section class="site-panel hud-frame">
          <header class="site-panel__head">
            <span class="site-panel__square" aria-hidden="true" />
            <h2 class="site-panel__title">本站信息</h2>
            <span class="site-panel__en">// SITE_CARD</span>
            <span class="site-panel__count">[ {{ pad(siteInfo.length) }} FIELDS ]</span>
          </header>

          <div class="site-panel__grid">
            <div v-for="(item, index) in siteInfo" :key="item.label" class="site-field">
              <span class="site-field__no">[ {{ pad(index + 1) }} ]</span>
              <span
                v-if="item.tone"
                class="site-field__logo"
                :class="`site-field__logo--${item.tone}`"
                :title="item.image ? `${item.label}预览` : `${item.label}未上传`"
              >
                <img v-if="item.image" :src="item.image" :alt="`${item.label}预览`" loading="lazy" />
                <span v-else aria-hidden="true">—</span>
              </span>
              <div class="site-field__main">
                <span class="site-field__label">{{ item.en }} / {{ item.label }}</span>
                <span class="site-field__value" :title="item.value">{{ item.value }}</span>
              </div>
              <button
                class="site-field__copy"
                :class="{ 'is-done': copiedIndex === index }"
                :aria-label="copiedIndex === index ? '已复制' : `复制${item.label}`"
                @click="copy(item.value, index)"
              >
                <AppIcon :name="copiedIndex === index ? 'check' : 'copy'" :size="13" />
              </button>
            </div>
          </div>

          <p v-if="applyNotice" class="site-panel__notice" role="status">{{ applyNotice }}</p>

          <footer class="site-panel__foot">
            <p class="site-panel__hint">// 如需交换友链，请先添加本站信息，再提交申请</p>
            <button class="site-panel__apply" @click="modalOpen = true">
              <AppIcon name="plus" :size="13" />
              [ 申请友链 ]
            </button>
          </footer>
        </section>

        <!-- 友链卡片：HUD 硬边索引墙，无 3D 倾斜 -->
        <div class="friend-grid">
          <a
            v-for="(friend, index) in friendList"
            :key="friend.id"
            :href="friend.url"
            target="_blank"
            rel="noopener noreferrer"
            v-reveal="{ delay: (index % 6) * 60 }"
            class="friend-card hud-frame"
          >
            <header class="friend-card__head">
              <span class="friend-card__no">[ {{ pad(index + 1) }} ]</span>
              <span class="friend-card__tag">// LINK_{{ pad(index + 1) }}</span>
              <span class="friend-card__arrow"><AppIcon name="arrow-up-right" :size="13" /></span>
            </header>

            <div class="friend-card__body">
              <img :src="friend.avatar" :alt="friend.name" class="friend-card__avatar" loading="lazy" />
              <div class="friend-card__info">
                <p class="friend-card__name">{{ friend.name }}</p>
                <p class="friend-card__desc">{{ friend.description }}</p>
              </div>
            </div>

            <footer class="friend-card__foot">
              <span class="friend-card__host">{{ friend.url.replace(/^https?:\/\//, '').split('/')[0] }}</span>
              <span>↗ VISIT</span>
            </footer>
          </a>
        </div>
      </div>
    </div>

    <!-- 申请友链：HUD 终端窗口，替换原生 alert -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="modalOpen" class="apply-modal" @click.self="closeModal">
          <div class="apply-modal__panel" role="dialog" aria-modal="true" aria-label="申请友链">
            <header class="apply-modal__bar">
              <span class="apply-modal__id">// NEW_FRIEND</span>
              <button class="apply-modal__close" aria-label="关闭" @click="closeModal">
                <AppIcon name="xmark" :size="14" />
              </button>
            </header>

            <div class="apply-modal__content">
              <h3 class="apply-modal__title">申请友链</h3>
              <p class="apply-modal__subtitle">// EXCHANGE_REQUEST · 请按以下要求提交</p>

              <div class="apply-notes">
                <p class="apply-notes__title">[ 友链须知 ]</p>
                <p v-for="(note, i) in [
                  '站点内容需健康向上，无违法违规内容',
                  '站点需能正常访问，且有一定原创内容',
                  '请先添加本站链接，再进行申请',
                  '本站保留最终解释权',
                ]" :key="i" class="apply-notes__item">
                  <span class="apply-notes__no">{{ pad(i + 1) }}</span>
                  {{ note }}
                </p>
              </div>

              <div class="apply-modal__fields">
                <label v-for="field in formFields" :key="field.key" class="apply-field">
                  <span class="apply-field__label">{{ field.label }}</span>
                  <input
                    v-model="form[field.key]"
                    class="apply-field__input"
                    :placeholder="field.placeholder"
                    @input="formError = ''"
                  />
                </label>
              </div>

              <p v-if="formError" class="apply-modal__error" role="alert">[ ! ] {{ formError }}</p>
            </div>

            <footer class="apply-modal__actions">
              <button class="apply-modal__btn apply-modal__btn--ghost" @click="closeModal">取消</button>
              <button class="apply-modal__btn apply-modal__btn--primary" :disabled="submitting" @click="submit">
                {{ submitting ? '[ 提交中… ]' : '[ 提交申请 ]' }}
              </button>
            </footer>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
/* Hero 读数 */
.friend-hero {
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

/* 本站信息面板 */
.site-panel {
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

  &__en,
  &__count {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);
  }

  &__count {
    margin-left: auto;
    font-size: 11px;
    color: var(--hud-red);
  }

  &__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;

    @media (min-width: 768px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  &__notice {
    margin: 14px 0 0;
    padding: 8px 10px;
    border-left: 2px solid var(--hud-red);
    background: rgb(230 57 70 / 5%);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-red);
  }

  &__foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 18px;
    padding-top: 14px;
    border-top: 1px solid var(--hud-line);
  }

  &__hint {
    margin: 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.06em;
    color: var(--hud-sub);
  }

  &__apply {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 10px 18px;
    border: 1px solid var(--hud-red);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 12px;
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

.site-field {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 11px;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-panel-2);

  &__no {
    flex: none;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    color: var(--hud-red);
  }

  /* 品牌标识预览：固定亮/暗底，确保两种素材在任意主题下都能辨识 */
  &__logo {
    display: inline-flex;
    flex: none;
    width: 38px;
    height: 38px;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border: 1px solid #ccc;
    background: #f2f2f2;
    color: #888;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 12px;

    img {
      display: block;
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }

    &--dark {
      border-color: #333;
      background: #101010;
      color: #777;
    }
  }

  &__main {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 3px;
  }

  &__label {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.06em;
    color: var(--hud-sub);
  }

  &__value {
    overflow: hidden;
    font-size: 12px;
    color: var(--hud-text);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__copy {
    display: inline-flex;
    flex: none;
    width: 28px;
    height: 28px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-line-2);
    color: var(--hud-sub);
    transition: border-color 0.2s ease, color 0.2s ease, background-color 0.2s ease;

    &:hover,
    &:focus-visible {
      outline: none;
      border-color: var(--hud-red);
      color: var(--hud-red);
    }

    &.is-done {
      border-color: var(--hud-red);
      color: #fff;
      background: var(--hud-red);
    }
  }
}

/* 友链索引墙 */
.friend-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 18px;
}

.friend-card {
  display: flex;
  flex-direction: column;
  padding: 14px 16px 12px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  color: var(--hud-text);
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);

    .friend-card__arrow {
      border-color: var(--hud-red);
      color: #fff;
    }
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
    padding-bottom: 9px;
    border-bottom: 1px solid var(--hud-line);
  }

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__tag {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }

  &__arrow {
    display: inline-flex;
    width: 24px;
    height: 24px;
    margin-left: auto;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-line-2);
    color: var(--hud-sub);
    transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;
  }

  &__body {
    display: flex;
    min-width: 0;
    flex: 1;
    align-items: center;
    gap: 12px;
  }

  &__avatar {
    width: 48px;
    height: 48px;
    flex: none;
    border: 1px solid var(--hud-line);
    object-fit: cover;
  }

  &__info {
    min-width: 0;
  }

  &__name {
    overflow: hidden;
    font-size: 14px;
    font-weight: 700;
    color: var(--hud-white);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__desc {
    display: -webkit-box;
    overflow: hidden;
    margin-top: 4px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--hud-sub);
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  &__foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 12px;
    padding-top: 9px;
    border-top: 1px solid var(--hud-line);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.06em;
    color: var(--hud-sub);
  }

  &__host {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

/* 申请弹窗：HUD 终端窗口 */
.apply-modal {
  position: fixed;
  z-index: 500;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgb(0 0 0 / 65%);

  &__panel {
    width: 100%;
    max-width: 520px;
    max-height: 88vh;
    overflow-y: auto;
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

  &__content {
    padding: 18px;
  }

  &__title {
    margin: 0;
    font-size: 17px;
    font-weight: 700;
    color: var(--hud-white);
  }

  &__subtitle {
    margin: 4px 0 16px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }

  &__fields {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 16px;
  }

  &__error {
    margin: 14px 0 0;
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
    padding: 9px 18px;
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

.apply-notes {
  padding: 12px 14px;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-panel-2);

  &__title {
    margin: 0 0 8px;
    font-size: 12px;
    font-weight: 700;
    color: var(--hud-white);
  }

  &__item {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin: 4px 0;
    font-size: 12px;
    line-height: 1.6;
    color: var(--hud-sub);
  }

  &__no {
    flex: none;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-red);
  }
}

.apply-field {
  display: flex;
  flex-direction: column;
  gap: 6px;

  &__label {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }

  &__input {
    width: 100%;
    padding: 9px 11px;
    border: 1px solid var(--hud-line-2);
    border-radius: 0;
    background: transparent;
    color: var(--hud-text);
    font-family: var(--hud-font);
    font-size: 13px;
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
  .site-panel__en,
  .friend-card__tag {
    display: none;
  }

  .site-panel__apply,
  .apply-modal__btn--primary {
    width: 100%;
    justify-content: center;
  }

  .apply-modal__actions {
    flex-direction: column-reverse;
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-panel__apply,
  .site-field__copy,
  .friend-card,
  .friend-card__arrow,
  .apply-modal__close,
  .apply-modal__btn,
  .apply-field__input,
  .fade-enter-active,
  .fade-leave-active {
    transition: none;
  }
}
</style>
