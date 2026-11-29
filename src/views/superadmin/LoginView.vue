<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppIcon from '@/components/common/AppIcon.vue';
import { fetchCaptcha } from '@/api/auth';
import { useAdminAuth } from '@/composables/useAdminAuth';

const router = useRouter();
const route = useRoute();
const { login, loggedIn } = useAdminAuth();

const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/superadmin';

const username = ref('');
const password = ref('');
const captcha = ref('');
const captchaId = ref('');
const captchaImage = ref('');
const error = ref('');
const submitting = ref(false);

async function refreshCaptcha() {
  try {
    const data = await fetchCaptcha();
    captchaId.value = data.id;
    captchaImage.value = data.image;
  } catch {
    error.value = '验证码加载失败';
  }
  captcha.value = '';
}

async function submit() {
  error.value = '';
  if (!username.value.trim() || !password.value || !captcha.value.trim()) {
    error.value = '账号、口令与验证码不能为空';
    return;
  }
  submitting.value = true;
  if (await login(username.value, password.value, captchaId.value, captcha.value.trim())) {
    router.replace(redirect);
  } else {
    error.value = '账号、口令或验证码错误';
    submitting.value = false;
    captcha.value = '';
    await refreshCaptcha();
  }
}

onMounted(refreshCaptcha);

// 已登录直接进控制台
if (loggedIn.value) router.replace(redirect);
</script>

<template>
  <div class="login-shell">
    <!-- 背景网格 -->
    <div class="login-shell__grid" aria-hidden="true" />

    <div class="login-box hud-frame">
      <!-- 顶部品牌 -->
      <header class="login-box__brand">
        <div class="login-box__logo">BS<span>//</span>ADMIN</div>
        <div class="login-box__sub">SUPERUSER CONTROL CENTER</div>
        <div class="login-box__serial">[ AUTH_GATE · 001 ]</div>
      </header>

      <div class="login-box__rule">
        <span>SECURE ACCESS</span>
        <span>// ROOT ONLY</span>
      </div>

      <form class="login-form" @submit.prevent="submit">
        <label class="login-form__field">
          <span class="login-form__label">
            <span class="login-form__no">01</span>
            USERNAME / 账号
          </span>
          <span class="login-form__input-wrap">
            <AppIcon name="ri-user-3-line" :size="15" />
            <input
              v-model="username"
              class="login-form__input"
              type="text"
              autocomplete="username"
              placeholder="输入管理员账号"
            />
          </span>
        </label>

        <label class="login-form__field">
          <span class="login-form__label">
            <span class="login-form__no">02</span>
            PASSWORD / 口令
          </span>
          <span class="login-form__input-wrap">
            <AppIcon name="ri-lock-2-line" :size="15" />
            <input
              v-model="password"
              class="login-form__input"
              type="password"
              autocomplete="current-password"
              placeholder="输入访问口令"
              @keyup.enter="submit"
            />
          </span>
        </label>

        <label class="login-form__field">
          <span class="login-form__label">
            <span class="login-form__no">03</span>
            VERIFY CODE / 验证码
          </span>
          <span class="login-form__captcha">
            <span class="login-form__input-wrap">
              <AppIcon name="ri-shield-check-line" :size="15" />
              <input
                v-model="captcha"
                class="login-form__input"
                type="text"
                autocomplete="off"
                maxlength="4"
                placeholder="输入图片验证码"
                @keyup.enter="submit"
              />
            </span>
            <button
              type="button"
              class="login-form__captcha-img"
              title="点击刷新验证码"
              :disabled="!captchaImage"
              @click="refreshCaptcha"
            >
              <img v-if="captchaImage" :src="captchaImage" alt="图片验证码" />
            </button>
          </span>
        </label>

        <p v-if="error" class="login-form__error">[ ERR ] {{ error }}</p>

        <button class="login-form__submit" type="submit" :disabled="submitting">
          <span>{{ submitting ? 'VERIFYING…' : '[ 进入控制台 ]' }}</span>
          <AppIcon name="ri-arrow-right-line" :size="15" />
        </button>
      </form>

      <RouterLink to="/" class="login-box__back">
        <AppIcon name="ri-arrow-left-s-line" :size="13" />
        返回前台站点
      </RouterLink>
    </div>

    <footer class="login-shell__foot">
      <span>[ SYSTEM ONLINE ]</span>
      <span>BS-ADMIN v2.6.0 · AUTH GATEWAY</span>
    </footer>
  </div>
</template>

<style scoped lang="scss">
.login-shell {
  position: relative;
  display: flex;
  min-height: 100vh;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 24px;
  background: var(--hud-bg);
  color: var(--hud-text);
  font-family: var(--hud-font);

  &__grid {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background-image:
      linear-gradient(to right, var(--hud-grid) 1px, transparent 1px),
      linear-gradient(to bottom, var(--hud-grid) 1px, transparent 1px);
    background-size: 28px 28px;
  }

  &__foot {
    position: absolute;
    bottom: 18px;
    left: 0;
    display: flex;
    width: 100%;
    justify-content: space-between;
    padding: 0 24px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);

    span:first-child {
      color: var(--hud-red);
    }
  }
}

.login-box {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 420px;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-panel);

  &__brand {
    padding: 22px 24px 18px;
    border-bottom: 1px solid var(--hud-line-2);
  }

  &__logo {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.06em;
    color: var(--hud-white);

    span {
      margin: 0 6px;
      color: var(--hud-red);
    }
  }

  &__sub {
    margin-top: 6px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.12em;
    color: var(--hud-sub);
  }

  &__serial {
    margin-top: 10px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-red);
  }

  &__rule {
    display: flex;
    justify-content: space-between;
    padding: 10px 24px;
    border-bottom: 1px solid var(--hud-line);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);

    span:last-child {
      color: var(--hud-red);
    }
  }

  &__back {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 14px;
    border-top: 1px solid var(--hud-line-2);
    font-size: 11px;
    color: var(--hud-sub);

    &:hover {
      color: var(--hud-red);
    }
  }
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 22px 24px 20px;

  &__field {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  &__label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }

  &__no {
    color: var(--hud-red);
  }

  &__input-wrap {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 12px;
    border: 1px solid var(--hud-line-2);
    background: transparent;
    color: var(--hud-sub);
    transition: border-color 0.15s ease;

    &:focus-within {
      border-color: var(--hud-red);
      color: var(--hud-red);
    }
  }

  &__captcha {
    display: flex;
    gap: 8px;

    .login-form__input-wrap {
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
    background: transparent;
    cursor: pointer;

    img {
      display: block;
      width: 100%;
      height: 100%;
    }

    &:hover:not(:disabled),
    &:focus-visible:not(:disabled) {
      outline: none;
      border-color: var(--hud-red);
    }

    &:disabled {
      cursor: wait;
    }
  }

  &__input {
    width: 100%;
    height: 42px;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--hud-text);
    font-family: var(--hud-font);
    font-size: 13px;

    &::placeholder {
      color: var(--hud-sub);
      opacity: 0.6;
    }
  }

  &__error {
    margin: -6px 0 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-red);
  }

  &__submit {
    display: flex;
    height: 44px;
    align-items: center;
    justify-content: center;
    gap: 10px;
    border: 1px solid var(--hud-red);
    background: var(--hud-red);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #fff;
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease;

    &:hover:not(:disabled),
    &:focus-visible:not(:disabled) {
      outline: none;
      background: transparent;
      color: var(--hud-red);
    }

    &:disabled {
      opacity: 0.7;
      cursor: wait;
    }
  }
}

@media (max-width: 480px) {
  .login-shell {
    padding: 16px;
  }

  .login-box__brand,
  .login-form {
    padding-left: 18px;
    padding-right: 18px;
  }

  .login-shell__foot span:last-child {
    display: none;
  }
}
</style>
