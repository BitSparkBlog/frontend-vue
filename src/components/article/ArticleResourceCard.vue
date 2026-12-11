<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import QRCode from 'qrcode';
import type { ArticleResource, PaymentOrderResult } from '@/types';
import {
  createPaymentOrderRequest,
  queryPaymentOrderRequest,
} from '@/api/site';
import { useVisitor } from '@/composables/useVisitor';
import { visitorToken } from '@/utils/auth';
import AppIcon from '@/components/common/AppIcon.vue';

const props = defineProps<{ resource: ArticleResource; articleId: string }>();

const { openGate } = useVisitor();

const isPaid = computed(() => props.resource.mode === 'paid');
const isLink = computed(() => props.resource.kind === 'link');
const priceText = computed(() => (props.resource.amountCent / 100).toFixed(2));
const size = computed(() => {
  const value = props.resource.size;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
});

/* ---------------- 付费购买 ---------------- */
const checkoutOpen = ref(false);
const channel = ref<'wechat' | 'alipay'>('wechat');
const submitting = ref(false);
const payError = ref('');
const qrDataUrl = ref('');
const currentOrderNo = ref('');
const paid = ref(false);
let pollTimer: ReturnType<typeof setInterval> | null = null;
const alipayFormHost = ref<HTMLElement | null>(null);

function stopPoll() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

function closeCheckout() {
  stopPoll();
  checkoutOpen.value = false;
  qrDataUrl.value = '';
  payError.value = '';
}

function openCheckout() {
  if (!visitorToken()) {
    openGate();
    return;
  }
  checkoutOpen.value = true;
  payError.value = '';
}

/** 切换支付方式：清理上一种方式遗留的二维码与轮询 */
function selectChannel(next: 'wechat' | 'alipay') {
  if (channel.value === next) return;
  stopPoll();
  channel.value = next;
  qrDataUrl.value = '';
  payError.value = '';
}

/** 提交支付：创建订单后按渠道展示二维码或跳转支付宝 */
async function submitPay() {
  submitting.value = true;
  payError.value = '';
  qrDataUrl.value = '';
  stopPoll();
  try {
    const device: 'pc' | 'h5' = window.matchMedia('(max-width: 767px)').matches ? 'h5' : 'pc';
    const order: PaymentOrderResult = await createPaymentOrderRequest(props.articleId, channel.value, device);
    if (order.paid || order.status === 'paid') {
      onPaid();
      return;
    }
    currentOrderNo.value = order.orderNo;
    if (order.payType === 'qrcode' && order.codeUrl) {
      qrDataUrl.value = await QRCode.toDataURL(order.codeUrl, {
        width: 220,
        margin: 1,
        color: { dark: '#111111', light: '#ffffff' },
      });
      startPoll();
    } else if (order.payType === 'form' && order.formHtml) {
      // 支付宝返回自动提交表单，注入到隐藏容器后立即提交跳转
      const host = alipayFormHost.value;
      if (!host) {
        payError.value = '支付页面初始化失败，请重试';
        return;
      }
      host.innerHTML = order.formHtml;
      const form = host.querySelector('form');
      if (form) form.submit();
    } else {
      payError.value = order.message || '支付发起失败，请稍后重试';
    }
  } catch (error) {
    payError.value = error instanceof Error ? error.message : '支付发起失败';
  } finally {
    submitting.value = false;
  }
}

/** 轮询订单状态：支付成功即解锁下载 */
function startPoll() {
  stopPoll();
  let elapsed = 0;
  pollTimer = setInterval(async () => {
    elapsed += 2;
    if (elapsed > 300 || !currentOrderNo.value) {
      stopPoll();
      payError.value = '支付超时，请重新发起';
      return;
    }
    try {
      const status = await queryPaymentOrderRequest(currentOrderNo.value);
      if (status.paid) {
        stopPoll();
        onPaid();
      } else if (status.status === 'closed') {
        stopPoll();
        payError.value = '订单已关闭，请重新发起';
      }
    } catch {
      // 轮询期间网络抖动不打断，下一轮继续
    }
  }, 2000);
}

function onPaid() {
  paid.value = true;
  stopPoll();
  checkoutOpen.value = false;
  qrDataUrl.value = '';
}

/** 链接型：免费直接打开已下发地址；付费走解锁接口校验订单后再打开 */
async function openLink() {
  // 免费链接随文章下发真实地址，无需请求接口
  if (!isPaid.value && props.resource.link) {
    window.open(props.resource.link, '_blank', 'noopener,noreferrer');
    return;
  }
  const token = visitorToken();
  // 付费链接必须先登记访客，否则后端无法识别已购订单
  if (isPaid.value && !token) {
    openGate();
    return;
  }
  try {
    const response = await fetch(`/api/article/resource/${encodeURIComponent(props.resource.key)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (response.status === 403) {
      if (isPaid.value) openCheckout();
      else openGate();
      return;
    }
    if (!response.ok) {
      throw new Error('链接获取失败，请稍后重试');
    }
    const result = (await response.json()) as { code: number; data?: { url: string } };
    const url = result.data?.url ?? '';
    if (!url) throw new Error('资源链接无效');
    window.open(url, '_blank', 'noopener,noreferrer');
  } catch (error) {
    payError.value = error instanceof Error ? error.message : '链接打开失败';
  }
}

/** 文件型付费下载：带访客 token 拿文件，未购返回 403 时弹收银台 */
async function downloadFile() {
  const token = visitorToken();
  if (!token) {
    openGate();
    return;
  }
  try {
    const response = await fetch(`/api/article/resource/${encodeURIComponent(props.resource.key)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.status === 403) {
      openCheckout();
      return;
    }
    if (!response.ok) {
      throw new Error('下载失败，请稍后重试');
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = props.resource.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    payError.value = error instanceof Error ? error.message : '下载失败';
  }
}

/** 统一入口：链接型跳转，文件型下载；付费均先校验购买状态 */
async function activate() {
  if (isLink.value) {
    await openLink();
  } else {
    await downloadFile();
  }
}

onBeforeUnmount(stopPoll);
</script>

<template>
  <div class="article-resource-card hud-frame">
    <div class="article-resource-card__head">
      <span class="article-resource-card__eyebrow">// ATTACHED_RESOURCE</span>
      <span class="article-resource-card__tag" :class="{ 'is-paid': isPaid }">
        {{ isPaid ? '付费资源' : '免费资源' }}
      </span>
    </div>
    <div class="article-resource-card__body">
      <AppIcon name="attachment" :size="22" class="article-resource-card__icon" />
      <div class="article-resource-card__meta">
        <div class="article-resource-card__nameline">
          <span class="article-resource-card__name" :title="resource.name">{{ resource.name }}</span>
          <span v-if="isPaid" class="article-resource-card__price">¥ {{ priceText }}</span>
        </div>
        <span class="article-resource-card__size">{{ isLink ? '外部链接' : size }}</span>
      </div>
      <!-- 文件型免费：直链下载，无需访客身份 -->
      <a
        v-if="!isLink && !isPaid"
        class="article-resource-card__download"
        :href="resource.url"
        download
      >
        <AppIcon name="download" :size="15" /> 下载
      </a>
      <button v-else type="button" class="article-resource-card__download" @click="activate()">
        <AppIcon :name="isLink ? 'link' : 'download'" :size="15" />
        <template v-if="isLink">{{ isPaid ? (paid ? '访问链接' : '购买 / 访问') : '访问链接' }}</template>
        <template v-else>{{ paid ? '立即下载' : '购买 / 下载' }}</template>
      </button>
    </div>

    <!-- 收银台 -->
    <div v-if="checkoutOpen" class="pay-checkout" role="dialog" aria-label="支付收银台">
      <div class="pay-checkout__backdrop" @click="closeCheckout"></div>
      <div class="pay-checkout__panel hud-frame">
        <div class="pay-checkout__head">
          <span class="pay-checkout__title">// CHECKOUT · 资源购买</span>
          <button type="button" class="pay-checkout__close" aria-label="关闭" @click="closeCheckout">×</button>
        </div>
        <div class="pay-checkout__amount">
          <span>应付金额</span>
          <strong>¥ {{ priceText }}</strong>
        </div>
        <div class="pay-checkout__tabs">
          <button
            type="button"
            :class="{ 'is-active': channel === 'wechat' }"
            @click="selectChannel('wechat')"
          >
            微信支付
          </button>
          <button
            type="button"
            :class="{ 'is-active': channel === 'alipay' }"
            @click="selectChannel('alipay')"
          >
            支付宝
          </button>
        </div>
        <div class="pay-checkout__stage">
          <button
            type="button"
            class="pay-checkout__primary"
            :disabled="submitting"
            @click="submitPay"
          >
            {{ submitting ? '正在发起支付…' : channel === 'wechat' ? '生成微信收款码' : '前往支付宝支付' }}
          </button>
          <div v-if="qrDataUrl" class="pay-checkout__qr">
            <img :src="qrDataUrl" alt="微信支付二维码" />
            <p>请使用微信扫码支付，支付完成后自动解锁下载</p>
          </div>
          <p v-if="payError" class="pay-checkout__error">{{ payError }}</p>
        </div>
      </div>
      <div ref="alipayFormHost" class="pay-checkout__alipay-host"></div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.article-resource-card {
  position: relative;
  margin: 2rem 0;
  padding: 14px 16px;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-panel);
  font-family: var(--hud-font);

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--hud-line-2);
  }

  &__eyebrow {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.12em;
    color: var(--hud-sub);
  }

  &__tag {
    padding: 2px 8px;
    font-size: 11px;
    color: var(--hud-sub);

    &.is-paid {
      color: var(--hud-red);
    }
  }

  &__body {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  &__icon {
    flex: none;
    color: var(--hud-red);
  }

  &__meta {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 4px;
  }

  &__nameline {
    display: flex;
    align-items: baseline;
    min-width: 0;
    gap: 8px;
  }

  &__name {
    min-width: 0;
    overflow: hidden;
    font-size: 13px;
    color: var(--hud-text);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__price {
    flex: none;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 12px;
    color: var(--hud-red);
    white-space: nowrap;
  }

  &__size {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
  }

  &__download {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 6px;
    padding: 7px 12px;
    border: 1px solid var(--hud-red);
    background: transparent;
    color: var(--hud-red);
    font-size: 12px;
    text-decoration: none;
    cursor: pointer;

    &:hover {
      background: var(--hud-red);
      color: #fff;
    }
  }
}

.pay-checkout {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;

  &__backdrop {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.72);
  }

  &__panel {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 380px;
    padding: 18px;
    border: 1px solid var(--hud-line-2);
    background: var(--hud-panel);
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 14px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--hud-line-2);
  }

  &__title {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);
  }

  &__close {
    border: 0;
    background: transparent;
    color: var(--hud-sub);
    font-size: 20px;
    line-height: 1;
    cursor: pointer;
  }

  &__amount {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 14px;
    font-size: 12px;
    color: var(--hud-sub);

    strong {
      font-family: 'SFMono-Regular', Consolas, monospace;
      font-size: 22px;
      color: var(--hud-red);
    }
  }

  &__tabs {
    display: flex;
    gap: 8px;
    margin-bottom: 14px;

    button {
      flex: 1;
      padding: 8px;
      border: 1px solid var(--hud-line-2);
      background: transparent;
      color: var(--hud-sub);
      font-size: 12px;
      cursor: pointer;

      &.is-active {
        border-color: var(--hud-red);
        color: var(--hud-red);
      }
    }
  }

  &__stage {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }

  &__primary {
    width: 100%;
    padding: 10px;
    border: 1px solid var(--hud-red);
    background: var(--hud-red);
    color: #fff;
    font-size: 13px;
    cursor: pointer;

    &:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  }

  &__qr {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;

    img {
      width: 220px;
      height: 220px;
      border: 1px solid var(--hud-line-2);
      background: #fff;
    }

    p {
      margin: 0;
      font-size: 11px;
      color: var(--hud-sub);
      text-align: center;
    }
  }

  &__error {
    margin: 0;
    font-size: 11px;
    color: var(--hud-red);
    text-align: center;
  }

  &__alipay-host {
    position: absolute;
    width: 0;
    height: 0;
    overflow: hidden;
  }
}
</style>
