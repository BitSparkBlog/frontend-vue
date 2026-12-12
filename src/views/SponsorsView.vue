<script setup lang="ts">
import { useSections } from '@/composables/useSection';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { sponsorTiers, sponsorRecords, brandPartners, webConfig } from '@/data';
import type { PaymentChannel, PaymentOrderResult } from '@/types';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import PaymentCheckout from '@/components/common/PaymentCheckout.vue';
import { useVisitor } from '@/composables/useVisitor';
import { submitSponsorRequest } from '@/api/site';
import { loadSection, siteData } from '@/stores/siteState';

const totalAmount = computed(() => sponsorRecords.reduce((sum, r) => sum + r.amount, 0));
const activeTier = ref<string>(sponsorTiers[0]?.id ?? '');
const selectedTier = computed(() => sponsorTiers.find((t) => t.id === activeTier.value));

/* 选中档位后的全屏飘心：2 秒一次性特效，纯 transform/opacity */
interface Heart {
  id: number;
  x: number;
  delay: number;
  drift: number;
  duration: number;
  size: number;
  opacity: number;
}
const hearts = ref<Heart[]>([]);
let heartSeq = 0;
let heartTimer: ReturnType<typeof setTimeout> | undefined;

function burstHearts() {
  if (heartTimer) clearTimeout(heartTimer);
  const batch = ++heartSeq;
  hearts.value = Array.from({ length: 18 }, (_, i) => ({
    id: batch * 100 + i,
    x: 4 + Math.random() * 92,
    delay: Math.random() * 300,
    drift: (Math.random() - 0.5) * 90,
    duration: 1100 + Math.random() * 500,
    size: 14 + Math.random() * 18,
    opacity: 0.5 + Math.random() * 0.45,
  }));
  heartTimer = setTimeout(() => (hearts.value = []), 2000);
}

function selectTier(id: string) {
  activeTier.value = id;
  burstHearts();
}

onUnmounted(() => {
  if (heartTimer) clearTimeout(heartTimer);
});

const { profile: visitor, openGate, load } = useVisitor();
const formOpen = ref(false);
const pendingForm = ref(false);
const form = ref({ siteName: '', url: '' });
const formError = ref('');
const submitNotice = ref('');
const checkoutOpen = ref(false);
const pendingCheckout = ref(false);
/** 支付金额优先取数值字段，兼容只填了金额文案的历史档位 */
const checkoutAmount = computed(() => {
  const tier = selectedTier.value;
  if (!tier) return 0;
  if (tier.amount > 0) return tier.amount;
  const match = String(tier.price ?? '').match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : 0;
});
const availableChannels = computed<PaymentChannel[]>(() => {
  const flags = siteData.paymentChannels;
  const list: PaymentChannel[] = [];
  if (flags?.wechat) list.push('wechat');
  if (flags?.alipay) list.push('alipay');
  return list;
});

onMounted(() => {
  void load();
  void loadSection('site', 'paymentChannels');
});

/** 登记完成后自动弹出赞助填写窗 */
watch(visitor, (value) => {
  if (!value) return;
  if (pendingForm.value) {
    pendingForm.value = false;
    formOpen.value = true;
  } else if (pendingCheckout.value) {
    pendingCheckout.value = false;
    checkoutOpen.value = true;
  }
});

function openSponsorForm() {
  if (!visitor.value) {
    pendingForm.value = true;
    openGate();
    return;
  }
  formOpen.value = true;
}

function closeForm() {
  formOpen.value = false;
  formError.value = '';
}

async function submitSponsor() {
  const siteName = form.value.siteName.trim();
  const url = form.value.url.trim();
  if (!siteName || !url) {
    formError.value = '网站名称与网站地址不能为空';
    return;
  }
  if (!/^https?:\/\//i.test(url)) {
    formError.value = '网站地址需以 http(s):// 开头';
    return;
  }
  if (!selectedTier.value) {
    formError.value = '请先选择一个赞助档位';
    return;
  }
  if (availableChannels.value.length === 0) {
    formError.value = '暂未开放在线支付，请联系站长';
    return;
  }
  // 确认赞助信息后进入收银台；下单在收银台点击支付时进行，支付成功由回调写赞助名单
  formError.value = '';
  formOpen.value = false;
  checkoutOpen.value = true;
}

async function createSponsorOrder(channel: PaymentChannel, device: 'pc' | 'h5'): Promise<PaymentOrderResult> {
  try {
    return await submitSponsorRequest({
      siteName: form.value.siteName.trim(),
      url: form.value.url.trim(),
      tierId: selectedTier.value?.id ?? '',
      channel,
      device,
    });
  } catch (error) {
    // 访客 token 失效时重新拉起登记，登记完成后保留表单回到收银台
    if (error instanceof Error && error.message.includes('访客身份')) {
      checkoutOpen.value = false;
      pendingCheckout.value = true;
      openGate();
    }
    throw error;
  }
}

async function onSponsorPaid() {
  checkoutOpen.value = false;
  form.value = { siteName: '', url: '' };
  submitNotice.value = '[ OK ] 支付成功，已显示在赞助名单';
  await loadSection('site', 'sponsorRecords');
  setTimeout(() => (submitNotice.value = ''), 5000);
}

/** CTA 行动按钮：定位到赞助档位区 */
const tiersRef = ref<HTMLElement | null>(null);
function gotoSponsorTiers() {
  tiersRef.value?.scrollIntoView({ block: 'start' });
}

useSections(['site/sponsorTiers', 'site/sponsorRecords', 'site/brandPartners']);
</script>

<template>
  <div>
    <PageHeroHeader title="赞助支持" subtitle="你的支持是我持续创作的动力" />

    <div class="container-page">
      <div class="page-content page-content--narrow">
        <!-- 环形头像 + 总览 -->
        <section class="mb-12 flex flex-col items-center gap-6 md:flex-row md:justify-center">
          <div class="sponsor-ring">
            <span class="sponsor-ring__glow" />
            <img :src="webConfig.avatar" alt="avatar" class="sponsor-ring__avatar" />
            <span class="sponsor-ring__badge"><AppIcon name="heart" /></span>
          </div>

          <div class="flex flex-col gap-3 px-4 text-center md:px-0 md:text-left">
            <h2 class="text-xl font-bold text-[var(--hud-white)]">感谢每一位赞助者</h2>
            <p class="max-w-md text-sm leading-relaxed text-[var(--hud-sub)]">
              本站所有内容均免费开放。如果你觉得我的文章对你有帮助，可以考虑请我喝杯咖啡 ☕️
            </p>
            <div class="flex justify-center gap-6 md:justify-start">
              <div>
                <p class="text-2xl font-bold text-[var(--hud-red)]">¥ {{ totalAmount.toFixed(0) }}</p>
                <p class="text-xs text-[var(--hud-sub)]">累计赞助</p>
              </div>
              <div>
                <p class="text-2xl font-bold text-[var(--hud-red)]">{{ sponsorRecords.length }}</p>
                <p class="text-xs text-[var(--hud-sub)]">赞助人数</p>
              </div>
              <div>
                <p class="text-2xl font-bold text-[var(--hud-red)]">{{ brandPartners.length }}</p>
                <p class="text-xs text-[var(--hud-sub)]">品牌伙伴</p>
              </div>
            </div>
          </div>
        </section>

        <!-- 赞助档位 -->
        <section ref="tiersRef" class="mb-12">
          <h2 class="section-title"><AppIcon name="layer-group" class="text-[var(--hud-red)]" /> 赞助档位</h2>
          <EmptyState v-if="!sponsorTiers.length" compact text="暂无赞助档位" hint="在后台配置档位后展示" />
          <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              v-for="(tier, index) in sponsorTiers"
              :key="tier.id"
              v-reveal="{ delay: (index % 4) * 70 }"
              class="tier-card"
              :class="{ 'tier-card--active': activeTier === tier.id }"
              :style="{ '--c': tier.color || 'var(--hud-red)' }"
              :aria-pressed="activeTier === tier.id"
              @click="selectTier(tier.id)"
            >
              <span class="tier-card__scale" aria-hidden="true" />
              <span class="tier-card__readout">
                <span class="tier-card__no">[ T-{{ String(index + 1).padStart(2, '0') }} ]</span>
                <span class="tier-card__state">{{ activeTier === tier.id ? '● SELECTED' : '□ STANDBY' }}</span>
              </span>
              <span v-if="tier.hot" class="tier-card__hot">// HOT</span>

              <span class="tier-card__head">
                <span class="tier-card__icon"><AppIcon :name="tier.icon" /></span>
                <span class="tier-card__id">
                  <span class="tier-card__name">{{ tier.name }}</span>
                  <span class="tier-card__desc">{{ tier.desc }}</span>
                </span>
              </span>

              <span class="tier-card__price">{{ tier.price }}</span>

              <span class="tier-card__rights">
                <span v-for="r in tier.rights" :key="r" class="tier-card__right">
                  <span class="tier-card__tick"><AppIcon name="check" size="11px" /></span>
                  {{ r }}
                </span>
              </span>

              <span class="tier-card__bar" aria-hidden="true" />
            </button>
          </div>

          <div v-if="selectedTier" class="mt-5 flex flex-wrap items-center justify-center gap-3 bg-[var(--hud-panel-2)] p-4 text-sm">
            <span class="text-[var(--hud-sub)]">已选择：</span>
            <span class="font-semibold" :style="{ color: selectedTier.color }">{{ selectedTier.name }} · {{ selectedTier.price }}</span>
            <button class="bg-[var(--hud-red)] px-5 py-1.5 text-xs text-white" @click="openSponsorForm">立即赞助</button>
          </div>
        </section>

        <!-- 品牌伙伴 -->
        <section class="mb-12">
          <h2 class="section-title"><AppIcon name="handshake" class="text-[var(--hud-red)]" /> 品牌伙伴</h2>
          <EmptyState v-if="!brandPartners.length" compact text="暂无品牌伙伴" hint="在后台添加品牌伙伴后展示" />
          <div v-else class="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <a
              v-for="brand in brandPartners"
              :key="brand.id"
              :href="brand.url"
              target="_blank"
              rel="noopener noreferrer"
              class="brand-card"
            >
              <img :src="brand.logo" :alt="brand.name" class="brand-card__logo" />
              <span class="brand-card__name">{{ brand.name }}</span>
            </a>
          </div>
        </section>

        <!-- 赞助名单 -->
        <section class="mb-12">
          <h2 class="section-title"><AppIcon name="list" class="text-[var(--hud-red)]" /> 赞助名单</h2>
          <p v-if="submitNotice" class="mb-4 border-l-2 border-[var(--hud-red)] bg-[var(--hud-panel-2)] px-3 py-2 font-mono text-xs text-[var(--hud-red)]" role="status">{{ submitNotice }}</p>
          <EmptyState v-if="!sponsorRecords.length" compact text="暂无赞助记录" hint="收到赞助后自动记录" />
          <div v-else class="overflow-hidden border border-[var(--hud-line)] ">
            <div
              v-for="(record, index) in sponsorRecords"
              :key="record.id"
              class="ledger-row"
              :style="{ animationDelay: `${index * 60}ms` }"
            >
              <img :src="record.avatar" alt="" class="h-9 w-9 object-cover" />
              <div class="min-w-0 flex-1">
                <a
                  v-if="record.url"
                  :href="record.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1 text-sm font-medium text-[var(--hud-white)] hover:text-[var(--hud-red)]"
                >
                  {{ record.name }} <AppIcon name="arrow-up-right" :size="11" />
                </a>
                <p v-else class="text-sm font-medium text-[var(--hud-white)]">{{ record.name }}</p>
                <p class="text-[11px] text-[var(--hud-sub)]">
                  {{ record.time }}
                  <span v-if="record.message" class="ml-2 text-[var(--hud-sub)]">「{{ record.message }}」</span>
                </p>
              </div>
              <span class="bg-[var(--hud-panel-2)] px-3 py-1 text-xs text-[var(--hud-red)]">{{ record.tier }}</span>
              <span class="w-16 text-right text-sm font-bold text-[var(--hud-red)]">¥{{ record.amount }}</span>
            </div>
          </div>
        </section>

        <!-- CTA：HUD 终端面板，替代纯红营销色块 -->
        <section class="cta-panel hud-frame">
          <header class="cta-panel__bar">
            <span class="cta-panel__id">// SUPPORT_REQUEST</span>
            <span class="cta-panel__count">[ OPEN ]</span>
          </header>

          <div class="cta-panel__body">
            <span class="cta-panel__icon"><AppIcon name="coffee" :size="18" /></span>
            <div class="cta-panel__copy">
              <h3 class="cta-panel__title">成为赞助者 <span class="cta-panel__no">[ 01 ]</span></h3>
              <p class="cta-panel__desc">每一份支持都会被认真对待，也会成为我继续写下去的理由。</p>
            </div>
            <button class="cta-panel__btn" @click="gotoSponsorTiers">
              <AppIcon name="coffee" :size="13" />
              [ 请我喝杯咖啡 ]
            </button>
          </div>
        </section>
      </div>
    </div>

    <Teleport to="body">
      <Transition name="fade">
        <div v-if="formOpen" class="sponsor-modal" @click.self="closeForm">
          <div class="sponsor-modal__panel hud-frame" role="dialog" aria-modal="true" aria-label="登记赞助">
            <header class="sponsor-modal__bar">
              <span class="sponsor-modal__id">// NEW_SPONSOR</span>
              <button class="sponsor-modal__close" aria-label="关闭" @click="closeForm">
                <AppIcon name="xmark" :size="14" />
              </button>
            </header>

            <div class="sponsor-modal__content">
              <h3 class="sponsor-modal__title">登记赞助</h3>
              <p class="sponsor-modal__subtitle">// 填写网站信息，确认后选择在线支付；支付成功即显示在赞助名单</p>

              <div v-if="selectedTier" class="sponsor-modal__tier">
                <span>已选档位 [ {{ selectedTier.name }} ]</span>
                <span class="sponsor-modal__amount">{{ selectedTier.price }}</span>
              </div>

              <div class="sponsor-modal__fields">
                <label class="sponsor-field">
                  <span class="sponsor-field__label">SITE_NAME / 网站名称 *</span>
                  <input
                    v-model="form.siteName"
                    class="sponsor-field__input"
                    maxlength="64"
                    placeholder="你的网站名称"
                    @input="formError = ''"
                  />
                </label>
                <label class="sponsor-field">
                  <span class="sponsor-field__label">SITE_URL / 网站地址 *</span>
                  <input
                    v-model="form.url"
                    class="sponsor-field__input"
                    maxlength="255"
                    placeholder="https://example.com"
                    @input="formError = ''"
                  />
                </label>
              </div>

              <p v-if="formError" class="sponsor-modal__error" role="alert">[ ! ] {{ formError }}</p>
            </div>

            <footer class="sponsor-modal__actions">
              <button class="sponsor-modal__btn sponsor-modal__btn--ghost" @click="closeForm">取消</button>
              <button class="sponsor-modal__btn sponsor-modal__btn--primary" @click="submitSponsor">[ 确认赞助 ]</button>
            </footer>
          </div>
        </div>
      </Transition>
    </Teleport>

    <PaymentCheckout
      v-if="checkoutOpen && selectedTier"
      :channels="availableChannels"
      :amount="checkoutAmount"
      title="赞助支持"
      :create-order="createSponsorOrder"
      @close="checkoutOpen = false"
      @paid="onSponsorPaid"
    />

    <Teleport to="body">
      <div v-if="hearts.length" class="heart-field" aria-hidden="true">
        <span
          v-for="heart in hearts"
          :key="heart.id"
          class="heart-field__item"
          :style="{
            '--x': `${heart.x}%`,
            '--drift': `${heart.drift}px`,
            '--size': `${heart.size}px`,
            '--o': heart.opacity,
            animationDelay: `${heart.delay}ms`,
            animationDuration: `${heart.duration}ms`,
          }"
        >
          <AppIcon name="poker-hearts-fill" />
        </span>
      </div>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 18px;
  color: var(--hud-white);
}

/* 全屏飘心：Teleport 到 body，pointer-events 关闭，不遮挡交互 */
.heart-field {
  position: fixed;
  z-index: 450;
  inset: 0;
  overflow: hidden;
  pointer-events: none;

  &__item {
    position: absolute;
    bottom: -40px;
    left: var(--x);
    color: var(--hud-red);
    font-size: var(--size);
    opacity: 0;
    will-change: transform, opacity;
    animation: heartFloat linear both;
  }
}

@keyframes heartFloat {
  0% {
    opacity: 0;
    transform: translate3d(0, 0, 0) rotate(0deg);
  }

  12% {
    opacity: var(--o);
  }

  100% {
    opacity: 0;
    transform: translate3d(var(--drift), -110vh, 0) rotate(28deg);
  }
}

.sponsor-ring {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 140px;
  height: 140px;

  /* HUD 硬边方框，替代旋转发光环 */
  &__glow {
    position: absolute;
    inset: 0;
    border: 1px solid var(--hud-red);
  }

  &__avatar {
    position: relative;
    z-index: 1;
    width: 118px;
    height: 118px;
    object-fit: cover;
    border: 1px solid var(--hud-red);
    background: var(--hud-panel);
  }

  &__badge {
    position: absolute;
    right: -1px;
    bottom: -1px;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    color: #fff;
    font-size: 14px;
    background-color: var(--hud-red);
  }
}

.tier-card {
  --ease-hud: cubic-bezier(0.16, 1, 0.3, 1);

  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 14px 16px 16px;
  text-align: left;
  cursor: pointer;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  background-image:
    linear-gradient(to right, var(--hud-grid) 1px, transparent 1px),
    linear-gradient(to bottom, var(--hud-grid) 1px, transparent 1px);
  background-size: 14px 14px;

  &:hover,
  &:focus-visible,
  &--active {
    border-color: var(--c);
    outline: none;
  }

  &--active {
    background-color: color-mix(in srgb, var(--c) 6%, var(--hud-panel));
  }

  /* 顶部标尺：选中时从左展开，纯 transform 动画 */
  &__scale {
    position: absolute;
    top: -1px;
    left: -1px;
    right: -1px;
    height: 3px;
    background: var(--c);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 0.4s var(--ease-hud);
  }

  &--active &__scale {
    transform: scaleX(1);
  }

  /* 底部读数条：hover 预览半程，选中满格 */
  &__bar {
    position: absolute;
    bottom: -1px;
    left: -1px;
    right: -1px;
    height: 2px;
    background: var(--c);
    transform: scaleX(0.12);
    transform-origin: left;
    transition: transform 0.4s var(--ease-hud);
  }

  &:hover &__bar,
  &:focus-visible &__bar {
    transform: scaleX(0.45);
  }

  &--active &__bar {
    transform: scaleX(1);
  }

  &__readout {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--hud-line);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }

  &--active &__state {
    color: var(--c);
  }

  &__hot {
    position: absolute;
    top: -9px;
    right: 8px;
    padding: 0 4px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.08em;
    color: var(--hud-red);
    background: var(--hud-panel);
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    margin-top: 14px;
  }

  &__icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border: 1px solid var(--c);
    font-size: 18px;
    color: var(--c);
    background: color-mix(in srgb, var(--c) 10%, transparent);
    transition: transform 0.25s var(--ease-hud);
  }

  &:hover &__icon,
  &:focus-visible &__icon {
    transform: translateY(-2px);
  }

  &--active &__icon {
    color: #fff;
    background: var(--c);
  }

  &__id {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 4px;
  }

  &__name {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: var(--hud-white);
  }

  &__desc {
    display: -webkit-box;
    min-height: 32px;
    overflow: hidden;
    font-size: 11px;
    line-height: 1.5;
    color: var(--hud-sub);
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  &__price {
    margin-top: 14px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 26px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    letter-spacing: -0.02em;
    color: var(--c);
  }

  &__rights {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 7px;
    width: 100%;
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px dashed var(--hud-line);
    font-size: 11.5px;
    color: var(--hud-sub);
  }

  &__right {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--hud-sub);
  }

  &__tick {
    display: inline-flex;
    flex: none;
    color: var(--c);
  }

  /* v-reveal 入场：只用 opacity/transform，避免 clip-path 干扰 IntersectionObserver */
  &.reveal-init {
    opacity: 0;
    transform: translateY(18px);
    transition:
      opacity 0.55s var(--ease-hud),
      transform 0.55s var(--ease-hud);
  }

  &.reveal-in {
    opacity: 1;
    transform: translateY(0);
  }

  /* 入场扫描线：reveal-in 后扫过一次，纯装饰，不参与可见性计算 */
  &::after {
    content: '';
    position: absolute;
    z-index: 3;
    inset: 0;
    pointer-events: none;
    opacity: 0;
    background: linear-gradient(
      to bottom,
      transparent calc(50% - 1px),
      color-mix(in srgb, var(--c) 45%, transparent) 50%,
      transparent calc(50% + 1px)
    );
  }

  &.reveal-in::after {
    animation: tierScan 0.7s var(--ease-hud) both;
  }
}

@keyframes tierScan {
  from {
    transform: translateY(-100%);
    opacity: 1;
  }

  to {
    transform: translateY(100%);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .tier-card {
    &.reveal-init {
      opacity: 1;
      transform: none;
      transition: none;
    }

    &::after {
      display: none;
    }

    &__scale,
    &__bar,
    &__icon {
      transition: none;
    }

    &:hover &__icon,
    &:focus-visible &__icon {
      transform: none;
    }
  }
}

.brand-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 18px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  transition: border-color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
  }

  &__logo {
    height: 42px;
    width: auto;
    object-fit: contain;
    filter: grayscale(1);
    transition: filter 0.3s;
  }

  &:hover &__logo {
    filter: grayscale(0);
  }

  &__name {
    font-size: 12.5px;
    color: var(--hud-sub);
  }
}

.ledger-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  border-left: 3px solid transparent;
  border-bottom: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  animation: ledgerIn 0.5s ease both;
  transition: all 0.25s;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    border-left-color: var(--hud-red);
    background-color: rgb(230 57 70 / 5%);
  }

  .dark & {
    border-color: var(--hud-line);
    background-color: var(--hud-panel);
  }
}

@keyframes ledgerIn {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* CTA：HUD 终端面板（网格底 + 四角角标），去纯红大色块与居中营销式排版 */
.cta-panel {
  border: 1px solid var(--hud-red);
  background-color: var(--hud-panel);
  font-family: var(--hud-font);

  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 16px;
    border-bottom: 1px solid var(--hud-red);
  }

  &__id,
  &__count {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.12em;
    color: var(--hud-red);
  }

  &__body {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 22px 20px;

    @media (max-width: 767px) {
      flex-wrap: wrap;
      gap: 12px;
      padding: 18px 16px;
    }
  }

  &__icon {
    display: inline-flex;
    width: 44px;
    height: 44px;
    flex: none;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-red);
    color: var(--hud-red);
  }

  &__copy {
    min-width: 0;
    flex: 1;
  }

  &__title {
    margin: 0;
    font-size: 17px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: var(--hud-white);
  }

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-red);
  }

  &__desc {
    margin: 6px 0 0;
    font-size: 12.5px;
    line-height: 1.7;
    color: var(--hud-sub);
  }

  &__btn {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    gap: 7px;
    margin-left: auto;
    padding: 12px 20px;
    border: 1px solid var(--hud-red);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: #fff;
    background: var(--hud-red);
    transition: color 0.2s ease, background-color 0.2s ease;

    &:hover,
    &:focus-visible {
      outline: none;
      color: var(--hud-red);
      background: transparent;
    }

    @media (max-width: 767px) {
      width: 100%;
      margin-left: 0;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .heart-field {
    display: none;
  }

  .cta-panel__btn {
    transition: none;
  }
}

/* 赞助登记弹窗：HUD 终端窗口 */
.sponsor-modal {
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
    max-width: 460px;
    max-height: 88vh;
    overflow-y: auto;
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
    cursor: pointer;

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

  &__tier {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 16px;
    padding: 9px 11px;
    border: 1px solid var(--hud-line-2);
    background: var(--hud-panel-2);
    font-size: 12px;
    color: var(--hud-sub);
  }

  &__amount {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__fields {
    display: flex;
    flex-direction: column;
    gap: 12px;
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
    cursor: pointer;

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

      &:hover:not(:disabled),
      &:focus-visible:not(:disabled) {
        outline: none;
        color: var(--hud-red);
        background: transparent;
      }

      &:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
    }
  }
}

.sponsor-field {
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
  .sponsor-modal__btn--primary {
    flex: 1;
  }
}
</style>
