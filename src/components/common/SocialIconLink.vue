<script setup lang="ts">
import { computed, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';

interface SocialItem {
  name: string;
  url: string;
  icon: string;
  type?: 'link' | 'image';
  image?: string;
}

const props = defineProps<{
  item: SocialItem;
  brandIcons?: string[];
}>();

const trigger = ref<HTMLElement | null>(null);
const preview = ref<{ left: number; top: number; placement: 'top' | 'bottom' } | null>(null);

const hasPreview = computed(() => props.item.type === 'image' && Boolean(props.item.image));

/** 浮层挂到 body：侧栏卡片有 overflow:hidden，普通绝对定位会被裁掉 */
function showPreview() {
  if (!hasPreview.value) return;
  const el = trigger.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const placement = rect.top >= 220 ? 'top' : 'bottom';
  preview.value = {
    left: Math.min(Math.max(rect.left + rect.width / 2, 108), window.innerWidth - 108),
    top: placement === 'top' ? rect.top - 8 : rect.bottom + 8,
    placement,
  };
}

function hidePreview() {
  preview.value = null;
}

const previewStyle = computed(() => {
  if (!preview.value) return {};
  return {
    left: `${preview.value.left}px`,
    top: `${preview.value.top}px`,
    transform: preview.value.placement === 'top' ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
  };
});
</script>

<template>
  <a
    ref="trigger"
    :href="item.url || undefined"
    :target="item.url ? '_blank' : undefined"
    :rel="item.url ? 'noopener noreferrer' : undefined"
    :tabindex="item.url ? undefined : 0"
    :title="item.name"
    :aria-label="item.name"
    class="social-icon-link"
    @mouseenter="showPreview"
    @mouseleave="hidePreview"
    @focus="showPreview"
    @blur="hidePreview"
  >
    <AppIcon
      :name="item.icon"
      :type="(brandIcons ?? []).includes(item.icon) ? 'brand' : 'solid'"
    />
    <Teleport to="body">
      <div
        v-if="preview && hasPreview"
        class="social-hover-preview"
        :style="previewStyle"
        role="tooltip"
      >
        <img :src="item.image" :alt="`${item.name} 图片`" class="social-hover-preview__img" />
        <span class="social-hover-preview__label">[ {{ item.name }} ]</span>
      </div>
    </Teleport>
  </a>
</template>

<style scoped lang="scss">
.social-icon-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.social-hover-preview {
  position: fixed;
  z-index: 90;
  padding: 6px;
  border: 1px solid var(--hud-line-2);
  background-color: var(--hud-panel);
  pointer-events: none;

  &__img {
    display: block;
    width: 168px;
    height: 168px;
    object-fit: contain;
    background-color: var(--hud-panel-2);
  }

  &__label {
    display: block;
    margin-top: 6px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    letter-spacing: 0.08em;
    text-align: center;
    color: var(--hud-red);
  }
}
</style>
