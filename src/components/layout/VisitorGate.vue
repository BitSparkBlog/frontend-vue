<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { fetchGuestAvatarsRequest } from '@/api/site';
import { useVisitor } from '@/composables/useVisitor';
import EmptyState from '@/components/common/EmptyState.vue';
import AppIcon from '@/components/common/AppIcon.vue';

const { gateOpen, loading, error, register, closeGate } = useVisitor();

const avatars = ref<string[]>([]);
const selected = ref('');
const username = ref('');
const password = ref('');
const localError = ref('');
const fetching = ref(false);

onMounted(async () => {
  fetching.value = true;
  try {
    const result = await fetchGuestAvatarsRequest();
    avatars.value = result.list.map((item) => item.url).filter(Boolean);
    selected.value = avatars.value[0] || '';
  } catch {
    avatars.value = [];
  } finally {
    fetching.value = false;
  }
});

watch(gateOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : '';
});

const canSubmit = computed(
  () =>
    /^[A-Za-z0-9]{1,32}$/.test(username.value.trim()) &&
    password.value.length >= 6 &&
    password.value.length <= 64 &&
    selected.value !== '',
);

async function submit() {
  const account = username.value.trim();
  if (selected.value === '') {
    localError.value = '请先选择一个头像';
    return;
  }
  if (!/^[A-Za-z0-9]+$/.test(account) || account.length > 32) {
    localError.value = '账号仅支持英文和数字，且不超过 32 位';
    return;
  }
  if (password.value.length < 6 || password.value.length > 64) {
    localError.value = '密码长度需为 6-64 位';
    return;
  }
  localError.value = '';
  await register(account, password.value, selected.value);
}
</script>

<template>
  <Teleport to="body">
    <Transition name="visitor-gate">
      <div
        v-if="gateOpen"
        class="visitor-gate"
        role="dialog"
        aria-modal="true"
        aria-label="访客身份登记"
      >
        <div class="visitor-gate__panel hud-frame">
          <header class="visitor-gate__head">
            <span class="visitor-gate__square" aria-hidden="true" />
            <h2 class="visitor-gate__title">访客身份登记</h2>
            <span class="visitor-gate__en">// VISITOR_IDENTITY</span>
            <button type="button" class="visitor-gate__close" aria-label="关闭" @click="closeGate">
              <AppIcon name="ri-close-line" :size="14" />
            </button>
          </header>

          <p class="visitor-gate__desc">
            选择一个头像并填写账号密码（未注册用户将自动注册），用于你在评论、留言中的身份展示。欢迎来到河南地下城。
          </p>

          <div class="visitor-gate__section">
            <span class="visitor-gate__label">AVATAR / 选择头像 *</span>
            <div v-if="fetching" class="visitor-gate__hint">[ LOADING ] 正在加载头像库…</div>
            <EmptyState
              v-else-if="!avatars.length"
              compact
              text="头像库为空"
              hint="请联系站主上传访客头像"
            />
            <div v-else class="visitor-gate__avatars">
              <button
                v-for="(url, index) in avatars"
                :key="url"
                type="button"
                class="visitor-gate__avatar"
                :class="{ 'is-selected': selected === url }"
                :aria-label="`选择头像 ${index + 1}`"
                :aria-pressed="selected === url"
                @click="selected = url"
              >
                <img :src="url" alt="" />
                <span class="visitor-gate__avatar-no">{{ String(index + 1).padStart(2, '0') }}</span>
              </button>
            </div>
          </div>

          <label class="visitor-gate__section visitor-gate__field">
            <span class="visitor-gate__label">ACCOUNT / 账号 *</span>
            <input
              v-model="username"
              class="visitor-gate__input"
              maxlength="32"
              placeholder="英文或数字"
              autocomplete="username"
              @input="localError = ''"
              @keyup.enter="submit"
            />
          </label>

          <label class="visitor-gate__section visitor-gate__field">
            <span class="visitor-gate__label">PASSWORD / 密码 *</span>
            <input
              v-model="password"
              class="visitor-gate__input"
              type="password"
              maxlength="64"
              placeholder="至少 6 位"
              autocomplete="current-password"
              @input="localError = ''"
              @keyup.enter="submit"
            />
          </label>

          <p v-if="localError || error" class="visitor-gate__error" role="alert">
            [ ! ] {{ localError || error }}
          </p>

          <footer class="visitor-gate__foot">
            <span class="visitor-gate__status">// IDENTITY_REQUIRED</span>
            <button
              type="button"
              class="visitor-gate__submit"
              :disabled="!canSubmit || loading"
              @click="submit"
            >
              {{ loading ? '[ 登记中… ]' : '[ 确认身份 ]' }}
            </button>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
.visitor-gate {
  position: fixed;
  inset: 0;
  z-index: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(0, 0, 0, 0.72);
  font-family: var(--hud-font);

  &__panel {
    width: 100%;
    max-width: 520px;
    max-height: 86vh;
    overflow-y: auto;
    padding: 20px 22px 22px;
    background: var(--hud-panel);
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 10px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--hud-line);
  }

  &__square {
    flex: none;
    width: 10px;
    height: 10px;
    background: var(--hud-red);
  }

  &__title {
    margin: 0;
    font-size: 16px;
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

  &__close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    margin-left: auto;
    padding: 0;
    border: 1px solid transparent;
    background: transparent;
    color: var(--hud-sub);
    cursor: pointer;

    &:hover,
    &:focus-visible {
      border-color: var(--hud-line-2);
      color: var(--hud-white);
      outline: none;
    }
  }

  &__desc {
    margin: 14px 0 0;
    font-size: 12px;
    line-height: 1.7;
    color: var(--hud-sub);
  }

  &__section {
    display: block;
    margin-top: 18px;
  }

  &__label {
    display: block;
    margin-bottom: 9px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.08em;
    color: var(--hud-sub);
  }

  &__hint {
    padding: 10px 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-sub);
  }

  &__avatars {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
    gap: 8px;
    max-height: 220px;
    overflow-y: auto;
    padding: 2px;
  }

  &__avatar {
    position: relative;
    padding: 0;
    border: 1px solid var(--hud-line-2);
    background: transparent;
    cursor: pointer;
    aspect-ratio: 1;

    &:hover,
    &:focus-visible {
      border-color: var(--hud-red);
      outline: none;
    }

    &.is-selected {
      border: 2px solid var(--hud-red);
    }

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__avatar-no {
    position: absolute;
    right: 2px;
    bottom: 2px;
    padding: 1px 3px;
    background: rgba(0, 0, 0, 0.72);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: #fff;
  }

  &__field {
    display: block;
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

    &:focus {
      border-color: var(--hud-red);
    }

    &::placeholder {
      color: var(--hud-sub);
      opacity: 0.7;
    }
  }

  &__error {
    margin: 14px 0 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-red);
  }

  &__foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid var(--hud-line);
  }

  &__status {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);
  }

  &__submit {
    padding: 10px 18px;
    border: 1px solid var(--hud-red);
    background: var(--hud-red);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: #fff;
    cursor: pointer;

    &:hover:not(:disabled),
    &:focus-visible:not(:disabled) {
      outline: none;
      color: var(--hud-red);
      background: transparent;
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }
}

.visitor-gate-enter-active,
.visitor-gate-leave-active {
  transition: opacity 0.2s ease;
}

.visitor-gate-enter-from,
.visitor-gate-leave-to {
  opacity: 0;
}
</style>
