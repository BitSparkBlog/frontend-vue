<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import QRCode from 'qrcode';
import type { PaymentChannel, PaymentOrderResult } from '@/types';
import { queryPaymentOrderRequest } from '@/api/site';
import AppIcon from '@/components/common/AppIcon.vue';

/**
 * 通用收银台：只渲染传入的可用通道，创建订单由调用方提供，
 * 二维码/轮询/支付宝跳转在本组件内统一处理。
 */
const props = defineProps<{
  /** 已开启且配置完整的通道，至少一项 */
  channels: PaymentChannel[];
  /** 应付金额（元） */
  amount: number;
  /** 标题，如「资源购买」「赞助支持」 */
  title: string;
  /** 创建订单：由调用方决定资源购买或赞助 */
  createOrder: (channel: PaymentChannel, device: 'pc' | 'h5') => Promise<PaymentOrderResult>;
}>();

const emit = defineEmits<{
  (event: 'close'): void;
  (event: 'paid'): void;
}>();

const channel = ref<PaymentChannel>(props.channels[0] ?? 'wechat');
const submitting = ref(false);
const error = ref('');
const qrDataUrl = ref('');
const currentOrderNo = ref('');
const alipayFormHost = ref<HTMLElement | null>(null);
let pollTimer: ReturnType<typeof setInterval> | null = null;

const amountText = computed(() => props.amount.toFixed(2));
const channelLabel = computed(() => (channel.value === 'wechat' ? '微信支付' : '支付宝'));
const actionLabel = computed(() => (channel.value === 'wechat' ? '生成收款码' : '前往支付宝支付'));

watch(
  () => props.channels,
  (list) => {
    if (list.length > 0 && !list.includes(channel.value)) {
      channel.value = list[0];
    }
  }
);

function stopPoll() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

onBeforeUnmount(stopPoll);

function selectChannel(next: PaymentChannel) {
  if (channel.value === next) return;
  stopPoll();
  channel.value = next;
  qrDataUrl.value = '';
  error.value = '';
}

async function submitPay() {
  submitting.value = true;
  error.value = '';
  qrDataUrl.value = '';
  stopPoll();
  try {
    const device: 'pc' | 'h5' = window.matchMedia('(max-width: 767px)').matches ? 'h5' : 'pc';
    const order = await props.createOrder(channel.value, device);
    if (order.paid || order.status === 'paid') {
      emit('paid');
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
      // 支付宝返回自动提交表单，注入隐藏容器后立即提交跳转
      const host = alipayFormHost.value;
      if (!host) {
        error.value = '支付页面初始化失败，请重试';
        return;
      }
      host.innerHTML = order.formHtml;
      const form = host.querySelector('form');
      if (form) form.submit();
    } else {
      error.value = order.message || '支付发起失败，请稍后重试';
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : '支付发起失败';
  } finally {
    submitting.value = false;
  }
}

/** 轮询订单状态：支付成功即通知调用方 */
function startPoll() {
  stopPoll();
  let elapsed = 0;
  pollTimer = setInterval(async () => {
    elapsed += 2;
    if (elapsed > 300 || !currentOrderNo.value) {
      stopPoll();
      error.value = '支付超时，请重新发起';
      return;
    }
    try {
      const status = await queryPaymentOrderRequest(currentOrderNo.value);
      if (status.paid) {
        stopPoll();
        emit('paid');
      } else if (status.status === 'closed') {
        stopPoll();
        error.value = '订单已关闭，请重新发起';
      }
    } catch {
      // 轮询期间网络抖动不打断，下一轮继续
    }
  }, 2000);
}
</script>

<template>
  <div class="pay-checkout" role="dialog" aria-label="支付收银台">
    <div class="pay-checkout__backdrop" @click="emit('close')"></div>
    <div class="pay-checkout__panel hud-frame">
      <div class="pay-checkout__head">
        <span class="pay-checkout__title">// CHECKOUT · {{ title }}</span>
        <button type="button" class="pay-checkout__close" aria-label="关闭" @click="emit('close')">
          <AppIcon name="xmark" :size="15" />
        </button>
      </div>
      <div class="pay-checkout__amount">
        <span>应付金额</span>
        <strong>¥ {{ amountText }}</strong>
      </div>
      <div v-if="channels.length > 1" class="pay-checkout__tabs">
        <button
          v-for="item in channels"
          :key="item"
          type="button"
          :class="{ 'is-active': channel === item }"
          @click="selectChannel(item)"
        >
          {{ item === 'wechat' ? '微信支付' : '支付宝' }}
        </button>
      </div>
      <p v-else class="pay-checkout__channel">支付方式 [ {{ channelLabel }} ]</p>
      <div class="pay-checkout__stage">
        <button type="button" class="pay-checkout__primary" :disabled="submitting" @click="submitPay">
          {{ submitting ? '正在发起支付…' : actionLabel }}
        </button>
        <div v-if="qrDataUrl" class="pay-checkout__qr">
          <img :src="qrDataUrl" alt="支付二维码" />
          <p>请使用微信扫码支付，支付完成后自动继续</p>
        </div>
        <p v-if="error" class="pay-checkout__error">{{ error }}</p>
      </div>
    </div>
    <div ref="alipayFormHost" class="pay-checkout__alipay-host"></div>
  </div>
</template>

<style scoped lang="scss">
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
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border: 0;
    background: transparent;
    color: var(--hud-sub);
    cursor: pointer;

    &:hover,
    &:focus-visible {
      outline: none;
      color: var(--hud-red);
    }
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

  &__channel {
    margin: 0 0 14px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.06em;
    color: var(--hud-sub);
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
