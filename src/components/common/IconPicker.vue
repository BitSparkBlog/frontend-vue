<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import { ICON_GROUPS, ICON_KEYWORDS, ICON_TOTAL } from '@/data/icons';

const props = defineProps<{
  modelValue: string;
  ariaLabel?: string;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const open = ref(false);
const keyword = ref('');
const trigger = ref<HTMLElement | null>(null);
const panel = ref<HTMLElement | null>(null);
const pos = ref({ top: 0, left: 0 });

const groups = computed(() => {
  const key = keyword.value.trim().toLowerCase();
  return ICON_GROUPS
    .map((group) => ({
      ...group,
      // 图标名与官方中英文关键词都参与匹配，例如搜索「上传」「direction」都能命中
      names: key
        ? group.names.filter(
            (name) =>
              name.toLowerCase().includes(key) ||
              (ICON_KEYWORDS[name] ?? '').toLowerCase().includes(key)
          )
        : group.names,
    }))
    .filter((group) => group.names.length > 0);
});
const matched = computed(() => groups.value.reduce((sum, group) => sum + group.names.length, 0));

/** 面板 Teleport 到 body 并使用 fixed 定位，避免被后台弹窗的 overflow 裁剪 */
function updatePosition() {
  if (!trigger.value) return;
  const rect = trigger.value.getBoundingClientRect();
  const panelHeight = Math.min(window.innerHeight * 0.6, 420);
  const openUp = window.innerHeight - rect.bottom < panelHeight + 12 && rect.top > panelHeight;
  pos.value = {
    top: openUp ? rect.top - panelHeight - 6 : rect.bottom + 6,
    left: Math.max(8, Math.min(rect.left, window.innerWidth - 376)),
  };
}

async function toggle() {
  open.value = !open.value;
  if (open.value) {
    keyword.value = '';
    await nextTick();
    updatePosition();
  }
}

function pick(name: string) {
  emit('update:modelValue', name);
  open.value = false;
}

function onDocumentClick(event: MouseEvent) {
  if (!open.value) return;
  const target = event.target as Node;
  if (trigger.value?.contains(target) || panel.value?.contains(target)) return;
  open.value = false;
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false;
}

function onViewportChange() {
  if (open.value) updatePosition();
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('resize', onViewportChange);
  window.addEventListener('scroll', onViewportChange, true);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick);
  document.removeEventListener('keydown', onKeydown);
  window.removeEventListener('resize', onViewportChange);
  window.removeEventListener('scroll', onViewportChange, true);
});
</script>

<template>
  <div class="icon-picker">
    <button
      ref="trigger"
      type="button"
      class="icon-picker__trigger"
      :aria-label="props.ariaLabel ?? '选择图标'"
      :aria-expanded="open"
      @click.stop="toggle"
    >
      <AppIcon v-if="modelValue" :name="modelValue" :size="15" />
      <span class="icon-picker__value">{{ modelValue || '[ 选择 ]' }}</span>
      <AppIcon name="angle-down" :size="11" />
    </button>

    <Teleport to="body">
      <div
        v-if="open"
        ref="panel"
        class="icon-picker__panel hud-frame"
        :style="{ top: `${pos.top}px`, left: `${pos.left}px` }"
        role="dialog"
        aria-label="图标选择器"
        @click.stop
      >
        <div class="icon-picker__search">
          <AppIcon name="search" :size="13" />
          <input
            v-model="keyword"
            class="icon-picker__input"
            type="text"
            placeholder="搜索图标名…"
            aria-label="搜索图标"
          />
        </div>

        <div class="icon-picker__scroll">
          <section v-for="group in groups" :key="group.en" class="icon-picker__group">
            <p class="icon-picker__group-label">
              <span>// {{ group.en }} · {{ group.label }}</span>
              <span>[ {{ String(group.names.length).padStart(2, '0') }} ]</span>
            </p>
            <div class="icon-picker__grid">
              <button
                v-for="name in group.names"
                :key="name"
                type="button"
                class="icon-picker__item"
                :class="{ 'is-active': name === modelValue }"
                :title="name"
                :aria-label="name"
                :aria-pressed="name === modelValue"
                @click="pick(name)"
              >
                <AppIcon :name="name" :size="18" />
              </button>
            </div>
          </section>
          <p v-if="!groups.length" class="icon-picker__empty">[ NO_MATCH ]</p>
        </div>

        <footer class="icon-picker__foot">
          <span>// ESC 关闭</span>
          <span>[ {{ matched }} / {{ ICON_TOTAL }} ]</span>
        </footer>
      </div>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
.icon-picker {
  position: relative;
  min-width: 0;

  &__trigger {
    display: inline-flex;
    width: 100%;
    height: 32px;
    align-items: center;
    gap: 7px;
    padding: 0 9px;
    border: 1px solid var(--hud-line-2);
    background-color: var(--hud-panel-2);
    color: var(--hud-text);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    cursor: pointer;
    transition: border-color 0.18s ease, color 0.18s ease;

    &:hover,
    &:focus-visible {
      outline: none;
      border-color: var(--hud-red);
      color: var(--hud-red);
    }
  }

  &__value {
    overflow: hidden;
    flex: 1;
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__panel {
    position: fixed;
    z-index: 700;
    display: flex;
    width: 360px;
    max-width: calc(100vw - 16px);
    max-height: min(60vh, 420px);
    flex-direction: column;
    border: 1px solid var(--hud-red);
    background-color: var(--hud-panel);
    color: var(--hud-text);
  }

  &__search {
    display: flex;
    flex: none;
    align-items: center;
    gap: 8px;
    padding: 8px;
    border-bottom: 1px solid var(--hud-line);

    /* 面板 Teleport 到 body，不继承后台 .admin-shell 下的 .admin-input 样式 */
    &:focus-within {
      border-bottom-color: var(--hud-red);
    }
  }

  &__input {
    width: 100%;
    min-width: 0;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--hud-text);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    outline: none;

    &::placeholder {
      color: var(--hud-sub);
      opacity: 0.65;
    }
  }

  &__scroll {
    flex: 1;
    overflow-y: auto;
  }

  &__group {
    padding: 8px 8px 10px;

    & + & {
      border-top: 1px solid var(--hud-line);
    }
  }

  &__group-label {
    display: flex;
    justify-content: space-between;
    margin: 0 0 8px;
    padding-bottom: 4px;
    border-bottom: 1px dashed var(--hud-line-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.06em;
    color: var(--hud-sub);
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 4px;
  }

  &__item {
    display: inline-flex;
    height: 44px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-line-2);
    color: var(--hud-text);
    cursor: pointer;
    transition: border-color 0.16s ease, color 0.16s ease, background-color 0.16s ease;

    &:hover,
    &:focus-visible {
      outline: none;
      border-color: var(--hud-red);
      color: var(--hud-red);
    }

    &.is-active {
      border-color: var(--hud-red);
      background-color: var(--hud-red);
      color: #fff;
    }
  }

  &__empty {
    padding: 24px 8px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    text-align: center;
    color: var(--hud-sub);
  }

  &__foot {
    display: flex;
    flex: none;
    justify-content: space-between;
    padding: 6px 8px;
    border-top: 1px solid var(--hud-line);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.06em;
    color: var(--hud-sub);
  }
}

@media (prefers-reduced-motion: reduce) {
  .icon-picker__trigger,
  .icon-picker__item {
    transition: none;
  }
}
</style>
