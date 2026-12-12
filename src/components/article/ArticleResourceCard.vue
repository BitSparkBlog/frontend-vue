<script setup lang="ts">
import { computed, ref } from 'vue';
import type { ArticleResource, PaymentChannel, PaymentOrderResult } from '@/types';
import { createPaymentOrderRequest } from '@/api/site';
import { useVisitor } from '@/composables/useVisitor';
import { visitorToken } from '@/utils/auth';
import { siteData } from '@/stores/siteState';
import AppIcon from '@/components/common/AppIcon.vue';
import PaymentCheckout from '@/components/common/PaymentCheckout.vue';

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
const paid = ref(false);
const payError = ref('');
const availableChannels = computed<PaymentChannel[]>(() => {
  const flags = siteData.paymentChannels;
  const list: PaymentChannel[] = [];
  if (flags?.wechat) list.push('wechat');
  if (flags?.alipay) list.push('alipay');
  return list;
});

function closeCheckout() {
  checkoutOpen.value = false;
}

function openCheckout() {
  if (!visitorToken()) {
    openGate();
    return;
  }
  if (availableChannels.value.length === 0) {
    payError.value = '暂未开放在线支付，请联系站长';
    return;
  }
  payError.value = '';
  checkoutOpen.value = true;
}

function createOrder(channel: PaymentChannel, device: 'pc' | 'h5'): Promise<PaymentOrderResult> {
  return createPaymentOrderRequest(props.articleId, channel, device);
}

function onPaid() {
  paid.value = true;
  checkoutOpen.value = false;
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

    <!-- 收银台：只展示已开启的支付通道 -->
    <PaymentCheckout
      v-if="checkoutOpen"
      :channels="availableChannels"
      :amount="resource.amountCent / 100"
      title="资源购买"
      :create-order="createOrder"
      @close="closeCheckout"
      @paid="onPaid"
    />
    <p v-if="payError" class="article-resource-card__error">{{ payError }}</p>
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

.article-resource-card__error {
  margin: 8px 0 0;
  font-size: 11px;
  color: var(--hud-red);
}
</style>
