<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useSection } from '@/composables/useSection';
import { useAdminToast } from '@/composables/useAdminToast';
import { siteData } from '@/stores/siteState';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AppIcon from '@/components/common/AppIcon.vue';
import {
  savePaymentSettingsRequest,
  type PaymentSettingsPayload,
} from '@/api/site';

useSection('admin/settings');

const { show } = useAdminToast();

const saving = ref(false);
const synced = ref(false);
const enabledCount = computed(() => Number(form.wechat.enabled) + Number(form.alipay.enabled));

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
    // 回显已配置值：含公钥与密钥明文，避免再次保存时把已有字段覆盖成空
    form.wechat.enabled = next.wechat.enabled;
    form.wechat.mchid = next.wechat.mchid;
    form.wechat.appid = next.wechat.appid;
    form.wechat.serialNo = next.wechat.serialNo;
    form.wechat.publicKeyId = next.wechat.publicKeyId;
    form.wechat.publicKey = next.wechat.publicKey;
    form.wechat.privateKey = next.wechat.privateKey;
    form.wechat.apiV3Key = next.wechat.apiV3Key;
    form.wechat.notifyUrl = next.wechat.notifyUrl;
    form.alipay.enabled = next.alipay.enabled;
    form.alipay.appId = next.alipay.appId;
    form.alipay.publicKey = next.alipay.publicKey;
    form.alipay.privateKey = next.alipay.privateKey;
    form.alipay.notifyUrl = next.alipay.notifyUrl;
    form.alipay.returnUrl = next.alipay.returnUrl;
    synced.value = true;
  },
  { deep: true, immediate: true }
);

async function save() {
  saving.value = true;
  try {
    const result = await savePaymentSettingsRequest(form);
    Object.assign(siteData.admin.paymentSettings, result.paymentSettings);
    // 明文回显：用保存后的视图回填密钥字段，保持界面与存储一致；清除操作返回空则显示空
    const saved = result.paymentSettings;
    form.wechat.publicKey = saved.wechat.publicKey;
    form.wechat.privateKey = saved.wechat.privateKey;
    form.wechat.apiV3Key = saved.wechat.apiV3Key;
    form.wechat.clearPrivateKey = false;
    form.wechat.clearApiV3Key = false;
    form.alipay.publicKey = saved.alipay.publicKey;
    form.alipay.privateKey = saved.alipay.privateKey;
    form.alipay.clearPrivateKey = false;
    show('支付配置已保存');
  } catch (error) {
    show(error instanceof Error ? error.message : '保存失败');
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
        <p class="admin-page__desc">微信支付 APIv3 与支付宝网页支付；已配置密钥回显明文，仅可在可信网络下管理</p>
      </div>
      <div class="admin-page__stat">
        <span>ACTIVE</span>{{ enabledCount }} / 2
      </div>
    </header>

    <div class="payment-grid">
      <!-- 微信支付 -->
      <AdminPanel title="微信支付" en="WECHAT_PAY_V3" :count="siteData.admin.paymentSettings?.wechat?.configured ? 1 : 0">
        <div class="pay-field pay-field--switch">
          <label class="pay-label" for="wx-enabled">启用微信支付</label>
          <label class="pay-toggle">
            <input id="wx-enabled" v-model="form.wechat.enabled" type="checkbox" />
            <span class="pay-toggle__track" aria-hidden="true"><span class="pay-toggle__thumb"></span></span>
            <span class="pay-toggle__state">{{ form.wechat.enabled ? '已启用 / ON' : '未启用 / OFF' }}</span>
          </label>
        </div>
        <p class="pay-status">
          <span class="pay-status__dot" :class="{ 'is-ready': siteData.admin.paymentSettings?.wechat?.configured }" aria-hidden="true"></span>
          状态：{{ siteData.admin.paymentSettings?.wechat?.configured ? '密钥已配置' : '尚未配置密钥' }}
          <span v-if="siteData.admin.paymentSettings?.wechat?.updatedAt">· 更新于 {{ siteData.admin.paymentSettings.wechat.updatedAt }}</span>
        </p>

        <div class="pay-field">
          <label class="pay-label" for="wx-mchid">商户号 mchid</label>
          <input id="wx-mchid" v-model="form.wechat.mchid" class="admin-input" placeholder="微信支付商户号" autocomplete="off" />
        </div>
        <div class="pay-field">
          <label class="pay-label" for="wx-appid">AppID</label>
          <input id="wx-appid" v-model="form.wechat.appid" class="admin-input" placeholder="公众号/小程序 AppID" autocomplete="off" />
        </div>
        <div class="pay-field">
          <label class="pay-label" for="wx-serial">商户证书序列号</label>
          <input id="wx-serial" v-model="form.wechat.serialNo" class="admin-input" placeholder="API 证书序列号" autocomplete="off" />
        </div>
        <div class="pay-field">
          <label class="pay-label" for="wx-keyid">微信支付公钥 ID</label>
          <input id="wx-keyid" v-model="form.wechat.publicKeyId" class="admin-input" placeholder="验签公钥 ID" autocomplete="off" />
        </div>
        <div class="pay-field">
          <label class="pay-label" for="wx-pubkey">微信支付公钥（PEM）</label>
          <textarea id="wx-pubkey" v-model="form.wechat.publicKey" class="admin-textarea" rows="4" placeholder="-----BEGIN PUBLIC KEY----- ...（验签公钥，可重复覆盖）" spellcheck="false" autocomplete="off"></textarea>
        </div>
        <div class="pay-field">
          <label class="pay-label" for="wx-privkey">商户私钥（PEM）</label>
          <textarea id="wx-privkey" v-model="form.wechat.privateKey" class="admin-textarea" rows="4" :placeholder="siteData.admin.paymentSettings?.wechat?.configured ? '已加密保存，留空保持不变' : '-----BEGIN PRIVATE KEY----- ...'" spellcheck="false" autocomplete="off"></textarea>
          <label v-if="siteData.admin.paymentSettings?.wechat?.configured" class="pay-clear">
            <input v-model="form.wechat.clearPrivateKey" type="checkbox" /> 清除已保存的私钥
          </label>
        </div>
        <div class="pay-field">
          <label class="pay-label" for="wx-apiv3">APIv3 密钥</label>
          <input id="wx-apiv3" v-model="form.wechat.apiV3Key" class="admin-input" type="text" placeholder="32 位 APIv3 密钥" autocomplete="off" />
          <label v-if="siteData.admin.paymentSettings?.wechat?.configured" class="pay-clear">
            <input v-model="form.wechat.clearApiV3Key" type="checkbox" /> 清除已保存的 APIv3 密钥
          </label>
        </div>
        <div class="pay-field">
          <label class="pay-label" for="wx-notify">支付回调地址</label>
          <input id="wx-notify" v-model="form.wechat.notifyUrl" class="admin-input" type="url" placeholder="https://域名/api/payment/notify/wechat" autocomplete="off" />
          <span class="pay-hint">需在微信商户平台配置相同地址；留空时下单请求不携带 notify_url</span>
        </div>
      </AdminPanel>

      <!-- 支付宝 -->
      <AdminPanel title="支付宝" en="ALIPAY_WEB" :count="siteData.admin.paymentSettings?.alipay?.configured ? 1 : 0">
        <div class="pay-field pay-field--switch">
          <label class="pay-label" for="ali-enabled">启用支付宝</label>
          <label class="pay-toggle">
            <input id="ali-enabled" v-model="form.alipay.enabled" type="checkbox" />
            <span class="pay-toggle__track" aria-hidden="true"><span class="pay-toggle__thumb"></span></span>
            <span class="pay-toggle__state">{{ form.alipay.enabled ? '已启用 / ON' : '未启用 / OFF' }}</span>
          </label>
        </div>
        <p class="pay-status">
          <span class="pay-status__dot" :class="{ 'is-ready': siteData.admin.paymentSettings?.alipay?.configured }" aria-hidden="true"></span>
          状态：{{ siteData.admin.paymentSettings?.alipay?.configured ? '密钥已配置' : '尚未配置密钥' }}
          <span v-if="siteData.admin.paymentSettings?.alipay?.updatedAt">· 更新于 {{ siteData.admin.paymentSettings.alipay.updatedAt }}</span>
        </p>

        <div class="pay-field">
          <label class="pay-label" for="ali-appid">AppID</label>
          <input id="ali-appid" v-model="form.alipay.appId" class="admin-input" placeholder="支付宝应用 AppID" autocomplete="off" />
        </div>
        <div class="pay-field">
          <label class="pay-label" for="ali-privkey">应用私钥（RSA2）</label>
          <textarea id="ali-privkey" v-model="form.alipay.privateKey" class="admin-textarea" rows="4" :placeholder="siteData.admin.paymentSettings?.alipay?.configured ? '已加密保存，留空保持不变' : '应用私钥，裸字符串或 PEM 均可'" spellcheck="false" autocomplete="off"></textarea>
          <label v-if="siteData.admin.paymentSettings?.alipay?.configured" class="pay-clear">
            <input v-model="form.alipay.clearPrivateKey" type="checkbox" /> 清除已保存的私钥
          </label>
        </div>
        <div class="pay-field">
          <label class="pay-label" for="ali-pubkey">支付宝公钥（验签）</label>
          <textarea id="ali-pubkey" v-model="form.alipay.publicKey" class="admin-textarea" rows="4" placeholder="支付宝公钥，裸字符串或 PEM 均可（可重复覆盖）" spellcheck="false" autocomplete="off"></textarea>
        </div>
        <div class="pay-field">
          <label class="pay-label" for="ali-notify">异步通知地址</label>
          <input id="ali-notify" v-model="form.alipay.notifyUrl" class="admin-input" type="url" placeholder="https://域名/api/payment/notify/alipay" autocomplete="off" />
          <span class="pay-hint">电脑网站支付与手机网站支付共用此地址</span>
        </div>
        <div class="pay-field">
          <label class="pay-label" for="ali-return">同步跳转地址</label>
          <input id="ali-return" v-model="form.alipay.returnUrl" class="admin-input" type="url" placeholder="https://域名/article/xxx" autocomplete="off" />
          <span class="pay-hint">支付完成后浏览器跳回的页面</span>
        </div>
      </AdminPanel>
    </div>

    <footer class="payment-foot">
      <span class="payment-foot__note">// WECHAT / ALIPAY · 密钥加密入库、明文回显；请勿在公共网络下打开此页</span>
      <button type="button" class="admin-btn admin-btn--primary" :disabled="saving" @click="save">
        <AppIcon name="check" :size="13" /> [ {{ saving ? '保存中' : '保存配置' }} ]
      </button>
    </footer>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

.payment-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--hud-space-2);

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
}

.pay-field {
  display: flex;
  flex-direction: column;
  gap: var(--hud-space-1);
  margin-bottom: var(--hud-space-2);
}

.pay-label {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  letter-spacing: 0.08em;
  color: var(--hud-sub);
}

.pay-status {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 var(--hud-space-2);
  padding: 8px 10px;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-panel-2);
  font-size: 11px;
  color: var(--hud-sub);

  span {
    color: inherit;

    & + span {
      margin-left: auto;
      white-space: nowrap;
    }
  }
}

.pay-status__dot {
  flex: 0 0 auto;
  width: 6px;
  height: 6px;
  border: 1px solid var(--hud-sub);
  background: transparent;

  &.is-ready {
    border-color: var(--hud-red);
    background: var(--hud-red);
  }
}

.pay-field--switch {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: var(--hud-space-2);
  padding-bottom: var(--hud-space-1);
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
    width: 38px;
    height: 20px;
    border: 1px solid var(--hud-line-2);
    background: var(--hud-panel-2);
    transition: border-color 0.15s ease, background-color 0.15s ease;
  }

  &__thumb {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 12px;
    height: 12px;
    background: var(--hud-sub);
    transition: transform 0.15s ease, background-color 0.15s ease;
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
      transform: translateX(18px);
      background: var(--hud-white);
    }
  }

  input:focus-visible + &__track {
    outline: 2px solid var(--hud-red);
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

  input {
    width: 14px;
    height: 14px;
    accent-color: var(--hud-red);
  }
}

.pay-hint {
  font-size: 10px;
  line-height: 1.5;
  color: var(--hud-sub);
  opacity: 0.75;
}

.admin-textarea {
  width: 100%;
  min-height: 80px;
  padding: 8px 10px;
  border: 1px solid var(--hud-line-2);
  background: transparent;
  color: var(--hud-text);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  line-height: 1.5;
  resize: vertical;
  outline: none;
  transition: border-color 0.15s ease;

  &::placeholder {
    color: var(--hud-sub);
    opacity: 0.65;
  }

  &:hover {
    border-color: var(--hud-sub);
  }

  &:focus {
    border-color: var(--hud-red);
  }
}

.payment-foot {
  position: sticky;
  z-index: 10;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-panel);

  &__note {
    margin-right: auto;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
  }
}

@media (max-width: 640px) {
  .payment-foot {
    flex-wrap: wrap;

    &__note {
      width: 100%;
      margin-bottom: 4px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .pay-toggle__track,
  .pay-toggle__thumb {
    transition: none;
  }
}
</style>
