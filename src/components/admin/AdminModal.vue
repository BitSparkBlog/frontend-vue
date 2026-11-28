<script setup lang="ts">
import AppIcon from '@/components/common/AppIcon.vue';

defineProps<{
  modelValue: boolean;
  title: string;
  en?: string;
  width?: string;
}>();

const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>();
const close = () => emit('update:modelValue', false);
</script>

<template>
  <Teleport to="body">
    <Transition name="admin-modal">
      <div v-if="modelValue" class="admin-modal" @click.self="close">
        <div class="admin-modal__panel" :style="{ maxWidth: width ?? '520px' }" role="dialog" aria-modal="true">
          <header class="admin-modal__bar">
            <span class="admin-modal__id">// {{ en ?? 'ADMIN_DIALOG' }}</span>
            <button class="admin-modal__close" aria-label="关闭" @click="close">
              <AppIcon name="ri-close-line" :size="14" />
            </button>
          </header>
          <h3 class="admin-modal__title">{{ title }}</h3>
          <div class="admin-modal__body"><slot /></div>
          <footer v-if="$slots.footer" class="admin-modal__foot"><slot name="footer" /></footer>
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
    align-items: center;
    justify-content: space-between;
    padding: 9px 12px;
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
    width: 26px;
    height: 26px;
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
    margin: 0;
    padding: 18px 18px 0;
    font-size: 16px;
    font-weight: 700;
    color: var(--hud-white);
  }

  &__body {
    padding: 16px 18px;
  }

  &__foot {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    padding: 14px 18px 18px;
    border-top: 1px solid var(--hud-line);
  }
}

.admin-modal-enter-active,
.admin-modal-leave-active {
  transition: opacity 0.18s ease;
}
.admin-modal-enter-from,
.admin-modal-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .admin-modal-enter-active,
  .admin-modal-leave-active {
    transition: none;
  }
}
</style>
