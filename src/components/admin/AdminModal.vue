<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';

const props = defineProps<{
  modelValue: boolean;
  title: string;
  en?: string;
  width?: string;
}>();

const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>();
const close = () => emit('update:modelValue', false);

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.modelValue) close();
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) window.addEventListener('keydown', onKeydown);
    else window.removeEventListener('keydown', onKeydown);
  },
  { immediate: true }
);

onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <Teleport to="body">
    <Transition name="admin-modal">
      <div v-if="modelValue" class="admin-modal" @click.self="close">
        <div
          class="admin-modal__panel"
          :style="{ maxWidth: width ?? '560px' }"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
        >
          <header class="admin-modal__bar">
            <span class="admin-modal__id">// {{ en ?? 'ADMIN_DIALOG' }}</span>
            <button class="admin-modal__close" aria-label="关闭" @click="close">
              <AppIcon name="ri-close-line" :size="14" />
            </button>
          </header>
          <h3 class="admin-modal__title">{{ title }}</h3>
          <div class="admin-modal__body"><slot /></div>
          <footer v-if="$slots.footer" class="admin-modal__foot">
            <span class="admin-modal__foot-note">// ESC 关闭</span>
            <div class="admin-modal__actions"><slot name="footer" /></div>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
.admin-modal {
  position: fixed;
  z-index: 600;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgb(0 0 0 / 62%);

  &__panel {
    width: 100%;
    max-height: calc(100vh - 32px);
    overflow-y: auto;
    border: 1px solid var(--hud-red);
    background: var(--hud-panel);
    color: var(--hud-text);
    box-shadow: none;
  }

  &__bar {
    display: flex;
    height: 38px;
    align-items: center;
    justify-content: space-between;
    padding: 0 12px;
    border-bottom: 1px solid var(--hud-line);
    background: var(--hud-panel-2);
  }

  &__id {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
    color: var(--hud-red);
  }

  &__close {
    display: inline-flex;
    width: 24px;
    height: 24px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-line-2);
    color: var(--hud-sub);
    transition: border-color 0.15s ease, color 0.15s ease;

    &:hover,
    &:focus-visible {
      outline: none;
      border-color: var(--hud-red);
      color: var(--hud-red);
    }
  }

  &__title {
    position: relative;
    margin: 0;
    padding: 16px 20px 14px 23px;
    border-bottom: 1px solid var(--hud-line);
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: var(--hud-white);

    &::before {
      content: '';
      position: absolute;
      top: 16px;
      bottom: 14px;
      left: 16px;
      width: 3px;
      background: var(--hud-red);
    }
  }

  &__body {
    padding: 20px;
  }

  &__foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 14px 20px 18px;
    border-top: 1px solid var(--hud-line);
    background: var(--hud-panel-2);
  }

  &__foot-note {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.06em;
    color: var(--hud-sub);
  }

  &__actions {
    display: flex;
    gap: 8px;
  }
}

.admin-modal-enter-active,
.admin-modal-leave-active {
  transition: opacity 0.18s ease;

  .admin-modal__panel {
    transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
  }
}
.admin-modal-enter-from,
.admin-modal-leave-to {
  opacity: 0;

  .admin-modal__panel {
    transform: translateY(-8px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .admin-modal-enter-active,
  .admin-modal-leave-active,
  .admin-modal-enter-active .admin-modal__panel,
  .admin-modal-leave-active .admin-modal__panel {
    transition: none;
  }
}

@media (max-width: 640px) {
  .admin-modal {
    padding: 10px;

    &__panel {
      max-height: calc(100vh - 20px);
    }

    &__title {
      padding: 14px 16px 12px 19px;

      &::before {
        top: 14px;
        bottom: 12px;
        left: 12px;
      }
    }

    &__body {
      padding: 16px;
    }

    &__foot {
      flex-direction: column;
      align-items: stretch;
      padding: 12px 16px 16px;
    }

    &__actions > * {
      flex: 1;
    }
  }
}
</style>
