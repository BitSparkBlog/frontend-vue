<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import { useSection } from '@/composables/useSection';
import { siteData } from '@/stores/siteState';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import {
  savePaymentSettingsRequest,
  type PaymentSettingsPayload,
} from '@/api/site';

useSection('admin/settings');

const saving = ref(false);
const message = ref('');
const synced = ref(false);

const form = reactive<PaymentSettingsPayload>({
  wechat: {
    enabled: false,
    mchid: '',
    appid: '',
    serialNo: '',
    publicKeyId: '',
    publicKey: '',
    notifyUrl: '',
    privateKey: '',
    clearPrivateKey: false,
    apiV3Key: '',
    clearApiV3Key: false,
  },
  alipay: {
    enabled: false,
    appId: '',
    publicKey: '',
    notifyUrl: '',
    returnUrl: '',
    privateKey: '',
    clearPrivateKey: false,
  },
});

watch(
  () => siteData.admin.paymentSettings,
  (next) => {
    if (synced.value || !next?.wechat || typeof next.wechat.configured !== 'boolean') return;
    // 密钥字段一律不回填：留空表示保持原值
    form.wechat.enabled = next.wechat.enabled;
    form.wechat.mchid = next.wechat.mchid;
    form.wechat.appid = next.wechat.appid;
    form.wechat.serialNo = next.wechat.serialNo;
    form.wechat.publicKeyId = next.wechat.publicKeyId;
    form.wechat.notifyUrl = next.wechat.notifyUrl;
    form.alipay.enabled = next.alipay.enabled;
    form.alipay.appId = next.alipay.appId;
    form.alipay.notifyUrl = next.alipay.notifyUrl;
    form.alipay.returnUrl = next.alipay.returnUrl;
    synced.value = true;
  },
  { deep: true, immediate: true }
);

async function save() {
  saving.value = true;
  message.value = '';
  try {
    const result = await savePaymentSettingsRequest(form);
    Object.assign(siteData.admin.paymentSettings, result.paymentSettings);
    form.wechat.privateKey = '';
    form.wechat.apiV3Key = '';
    form.wechat.clearPrivateKey = false;
    form.wechat.clearApiV3Key = false;
    form.alipay.privateKey = '';
    form.alipay.clearPrivateKey = false;
    message.value = '支付配置已保存';
  } catch (error) {
    message.value = error instanceof Error ? error.message : '保存失败';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// PAYMENT_MODULE [ SETTINGS ]</p>
        <h1 class="admin-page__title">支付配置</h1>
        <p class="admin-page__desc">微信支付 APIv3 与支付宝网页支付；密钥仅服务端加密保存，不回显明文</p>
      </div>
    </header>

    <div class="payment-grid">
      <!-- 微信支付 -->
      <AdminPanel title="微信支付" en="WECHAT_PAY_V3" :count="siteData.admin.paymentSettings?.wechat?.configured ? 1 : 0">
        <div class="pay-field pay-field--switch">
          <span class="pay-label">启用微信支付</span>
          <label class="pay-toggle">
            <input v-model="form.wechat.enabled" type="checkbox" />
            <span class="pay-toggle__track" aria-hidden="true"><span class="pay-toggle__thumb"></span></span>
            <span class="pay-toggle__state">{{ form.wechat.enabled ? '已启用 / ON' : '未启用 / OFF' }}</span>
          </label>
        </div>
        <p class="pay-status">
          状态：{{ siteData.admin.paymentSettings?.wechat?.configured ? '密钥已配置' : '尚未配置密钥' }}
          <span v-if="siteData.admin.paymentSettings?.wechat?.updatedAt">· 更新于 {{ siteData.admin.paymentSettings.wechat.updatedAt }}</span>
        </p>

        <div class="pay-field">
          <label class="pay-label">商户号 mchid</label>
          <input v-model="form.wechat.mchid" class="admin-input" placeholder="微信支付商户号" />
        </div>
        <div class="pay-field">
          <label class="pay-label">AppID</label>
          <input v-model="form.wechat.appid" class="admin-input" placeholder="公众号/小程序 AppID" />
        </div>
        <div class="pay-field">
          <label class="pay-label">商户证书序列号</label>
          <input v-model="form.wechat.serialNo" class="admin-input" placeholder="API 证书序列号" />
        </div>
        <div class="pay-field">
          <label class="pay-label">微信支付公钥 ID</label>
          <input v-model="form.wechat.publicKeyId" class="admin-input" placeholder="验签公钥 ID" />
        </div>
        <div class="pay-field">
          <label class="pay-label">微信支付公钥（PEM）</label>
          <textarea v-model="form.wechat.publicKey" class="admin-textarea" rows="4" placeholder="-----BEGIN PUBLIC KEY----- ...（验签公钥，可重复覆盖）"></textarea>
        </div>
        <div class="pay-field">
          <label class="pay-label">商户私钥（PEM）</label>
          <textarea v-model="form.wechat.privateKey" class="admin-textarea" rows="4" :placeholder="siteData.admin.paymentSettings?.wechat?.configured ? '已加密保存，留空保持不变' : '-----BEGIN PRIVATE KEY----- ...'"></textarea>
          <label v-if="siteData.admin.paymentSettings?.wechat?.configured" class="pay-clear">
            <input v-model="form.wechat.clearPrivateKey" type="checkbox" /> 清除已保存的私钥
          </label>
        </div>
        <div class="pay-field">
          <label class="pay-label">APIv3 密钥</label>
          <input v-model="form.wechat.apiV3Key" class="admin-input" type="password" :placeholder="siteData.admin.paymentSettings?.wechat?.configured ? '已加密保存，留空保持不变' : '32 位 APIv3 密钥'" />
          <label v-if="siteData.admin.paymentSettings?.wechat?.configured" class="pay-clear">
            <input v-model="form.wechat.clearApiV3Key" type="checkbox" /> 清除已保存的 APIv3 密钥
          </label>
        </div>
        <div class="pay-field">
          <label class="pay-label">支付回调地址</label>
          <input v-model="form.wechat.notifyUrl" class="admin-input" placeholder="https://域名/api/payment/notify/wechat" />
          <span class="pay-hint">需在微信商户平台配置相同地址；留空时下单请求不携带 notify_url</span>
        </div>
      </AdminPanel>

      <!-- 支付宝 -->
      <AdminPanel title="支付宝" en="ALIPAY_WEB" :count="siteData.admin.paymentSettings?.alipay?.configured ? 1 : 0">
        <div class="pay-field pay-field--switch">
          <span class="pay-label">启用支付宝</span>
          <label class="pay-toggle">
            <input v-model="form.alipay.enabled" type="checkbox" />
            <span class="pay-toggle__track" aria-hidden="true"><span class="pay-toggle__thumb"></span></span>
            <span class="pay-toggle__state">{{ form.alipay.enabled ? '已启用 / ON' : '未启用 / OFF' }}</span>
          </label>
        </div>
        <p class="pay-status">
          状态：{{ siteData.admin.paymentSettings?.alipay?.configured ? '密钥已配置' : '尚未配置密钥' }}
          <span v-if="siteData.admin.paymentSettings?.alipay?.updatedAt">· 更新于 {{ siteData.admin.paymentSettings.alipay.updatedAt }}</span>
        </p>

        <div class="pay-field">
          <label class="pay-label">AppID</label>
          <input v-model="form.alipay.appId" class="admin-input" placeholder="支付宝应用 AppID" />
        </div>
        <div class="pay-field">
          <label class="pay-label">应用私钥（RSA2）</label>
          <textarea v-model="form.alipay.privateKey" class="admin-textarea" rows="4" :placeholder="siteData.admin.paymentSettings?.alipay?.configured ? '已加密保存，留空保持不变' : '应用私钥，裸字符串或 PEM 均可'"></textarea>
          <label v-if="siteData.admin.paymentSettings?.alipay?.configured" class="pay-clear">
            <input v-model="form.alipay.clearPrivateKey" type="checkbox" /> 清除已保存的私钥
          </label>
        </div>
        <div class="pay-field">
          <label class="pay-label">支付宝公钥（验签）</label>
          <textarea v-model="form.alipay.publicKey" class="admin-textarea" rows="4" placeholder="支付宝公钥，裸字符串或 PEM 均可（可重复覆盖）"></textarea>
        </div>
        <div class="pay-field">
          <label class="pay-label">异步通知地址</label>
          <input v-model="form.alipay.notifyUrl" class="admin-input" placeholder="https://域名/api/payment/notify/alipay" />
          <span class="pay-hint">电脑网站支付与手机网站支付共用此地址</span>
        </div>
        <div class="pay-field">
          <label class="pay-label">同步跳转地址</label>
          <input v-model="form.alipay.returnUrl" class="admin-input" placeholder="https://域名/article/xxx" />
          <span class="pay-hint">支付完成后浏览器跳回的页面</span>
        </div>
      </AdminPanel>
    </div>

    <div class="payment-foot">
      <button type="button" class="admin-btn admin-btn--primary" :disabled="saving" @click="save">
        {{ saving ? '保存中…' : '[ 保存支付配置 ]' }}
      </button>
      <span v-if="message" class="payment-msg">{{ message }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

.payment-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
}

.pay-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
}

.pay-label {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  letter-spacing: 0.08em;
  color: var(--hud-sub);
}

.pay-status {
  margin: 0 0 16px;
  padding: 8px 10px;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-panel-2);
  font-size: 11px;
  color: var(--hud-sub);

  span {
    color: var(--hud-sub);
  }
}

.pay-field--switch {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--hud-line-2);
}

.pay-toggle {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  user-select: none;

  // 原生 checkbox 仅保留可访问性与键盘焦点，视觉完全交给轨道
  input {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  &__track {
    position: relative;
    flex: 0 0 auto;
    width: 42px;
    height: 22px;
    border: 1px solid var(--hud-line-2);
    background: var(--hud-panel-2);
    transition: background 0.15s ease, border-color 0.15s ease;
  }

  &__thumb {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    background: var(--hud-sub);
    transition: transform 0.15s ease, background 0.15s ease;
  }

  &__state {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.06em;
    color: var(--hud-sub);
    min-width: 78px;
  }

  input:checked + &__track {
    border-color: var(--hud-red);
    background: var(--hud-red);

    .pay-toggle__thumb {
      transform: translateX(20px);
      background: var(--hud-bg);
    }
  }

  input:focus-visible + &__track {
    outline: 1px solid var(--hud-red);
    outline-offset: 2px;
  }
}

.pay-clear {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--hud-text);
  cursor: pointer;
}

.pay-hint {
  font-size: 10px;
  color: var(--hud-sub);
}

.admin-textarea {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-bg);
  color: var(--hud-text);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  line-height: 1.5;
  resize: vertical;

  &:focus {
    border-color: var(--hud-red);
    outline: none;
  }
}

.payment-foot {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--hud-line-2);
}

.payment-msg {
  font-size: 12px;
  color: var(--hud-red);
}
</style>
