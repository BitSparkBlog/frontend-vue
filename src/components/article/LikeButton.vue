<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
/**
 * LikeButton —— 点赞按钮
 *
 * HUD 硬边：主题红方块，点击时数字上冲 + 短促高亮，
 * 去掉源站的涟漪/辉光/粒子/弹性连击等花哨动效，保持克制的终端反馈。
 * 两种用法：hero（封面白字，跟着图走）/ minimal（操作栏方框内）。
 */
const props = withDefaults(
  defineProps<{
    count: number;
    variant?: 'hero' | 'minimal';
    liked?: boolean;
    disabled?: boolean;
  }>(),
  { variant: 'minimal', liked: false, disabled: false },
);

const emit = defineEmits<{ (e: 'like'): void }>();

const bump = ref(false);
let bumpTimer = 0;

function handleLike() {
  if (props.disabled) return;
  emit('like');
  bump.value = false;
  window.clearTimeout(bumpTimer);
  // 下一帧再置 true，保证连点也能重新触发动画
  requestAnimationFrame(() => {
    bump.value = true;
    bumpTimer = window.setTimeout(() => (bump.value = false), 260);
  });
}

onBeforeUnmount(() => window.clearTimeout(bumpTimer));
</script>

<template>
  <!-- Hero：封面上的红方块 + 计数 -->
  <div v-if="variant === 'hero'" class="lb-hero">
    <button
      type="button"
      class="lb-hero__btn"
      :class="{ 'is-liked': liked }"
      :disabled="disabled"
      :aria-label="liked ? `取消点赞，当前 ${count} 次` : `点赞，当前 ${count} 次`"
      @click="handleLike"
    >
      <AppIcon :name="liked ? 'ri-heart-fill' : 'ri-heart-line'" :size="11" />
    </button>
    <span class="lb-hero__count" :class="{ 'is-bump': bump }">{{ count }}</span>
  </div>

  <!-- 操作栏：红方块图标 + 计数 -->
  <button
    v-else
    type="button"
    class="lb-min"
    :class="{ 'is-liked': liked }"
    :disabled="disabled"
    :aria-label="liked ? `取消点赞，当前 ${count} 次` : `点赞，当前 ${count} 次`"
    @click="handleLike"
  >
    <AppIcon
      :name="liked ? 'ri-heart-fill' : 'ri-heart-line'"
      class="lb-min__icon"
      :class="{ 'is-bump': bump }"
    />
    <span class="lb-min__count" :class="{ 'is-bump': bump }">{{ count }}</span>
  </button>
</template>

<style scoped lang="scss">
/* ---------------- Hero ---------------- */
.lb-hero {
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  gap: 6px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  user-select: none;
}

.lb-hero__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: 1px solid var(--hud-red);
  color: var(--hud-red);
  background: rgb(0 0 0 / 30%);
  cursor: pointer;
  transition: color 0.2s, background-color 0.2s;

  &:hover {
    color: #fff;
    background: var(--hud-red);
  }

  &.is-liked {
    border-color: transparent;
    background-color: rgb(230 57 70 / 18%);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

.lb-hero__count {
  display: inline-block;
  font-variant-numeric: tabular-nums;
}

/* ---------------- minimal ---------------- */
.lb-min {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 600;
  color: var(--hud-sub);
  cursor: pointer;
  user-select: none;
  transition: color 0.2s, background-color 0.2s;

  &:hover,
  &:focus-visible {
    outline: none;
    color: var(--hud-red);
    background-color: rgb(230 57 70 / 8%);
  }

  &.is-liked {
    color: var(--hud-red);
    background-color: rgb(230 57 70 / 12%);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

.lb-min__icon {
  font-size: 16px;
  color: var(--hud-red);
}

.lb-min__count {
  font-variant-numeric: tabular-nums;
}

/* 数字/图标短促上冲：指数缓出，无回弹 */
.is-bump {
  animation: lb-bump 0.26s cubic-bezier(0.25, 1, 0.5, 1);
}

@keyframes lb-bump {
  0% {
    scale: 1;
  }
  45% {
    scale: 1.28;
  }
  100% {
    scale: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .is-bump {
    animation: none;
  }
}
</style>
