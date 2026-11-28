<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

/**
 * Typed —— 打字机效果
 * 对齐源站参数：typeSpeed 100 / backSpeed 30 / loop
 */
const props = withDefaults(
  defineProps<{
    strings: string[];
    typeSpeed?: number;
    backSpeed?: number;
    startDelay?: number;
    backDelay?: number;
    loop?: boolean;
  }>(),
  {
    typeSpeed: 100,
    backSpeed: 30,
    startDelay: 300,
    backDelay: 1800,
    loop: true,
  }
);

const text = ref('');
let timer: ReturnType<typeof setTimeout> | null = null;
let idx = 0;
let charIdx = 0;
let deleting = false;
let stopped = false;

function tick() {
  if (stopped) return;
  const current = props.strings[idx] ?? '';
  const delay = deleting ? props.backSpeed : props.typeSpeed;

  if (!deleting) {
    charIdx++;
    text.value = current.slice(0, charIdx);
    if (charIdx >= current.length) {
      deleting = true;
      timer = setTimeout(tick, props.backDelay);
      return;
    }
  } else {
    charIdx--;
    text.value = current.slice(0, charIdx);
    if (charIdx <= 0) {
      deleting = false;
      idx++;
      if (idx >= props.strings.length) {
        if (!props.loop) {
          stopped = true;
          return;
        }
        idx = 0;
      }
    }
  }
  timer = setTimeout(tick, delay);
}

onMounted(() => {
  timer = setTimeout(tick, props.startDelay);
});

onBeforeUnmount(() => {
  stopped = true;
  if (timer) clearTimeout(timer);
});
</script>

<template>
  <span class="typed">
    <!-- 视觉层：逐字动画 + 终端光标，读屏跳过避免逐字朗读 -->
    <span class="typed__visual" aria-hidden="true">
      <span class="typed__prompt">&gt;</span>
      <span class="typed__bracket">[</span>
      <span class="typed__text">{{ text }}</span>
      <span class="typed__cursor" />
      <span class="typed__bracket">]</span>
    </span>
    <!-- 读屏层：直接给出完整句子 -->
    <span class="typed__sr">{{ strings[0] }}</span>
  </span>
</template>

<style scoped lang="scss">
.typed {
  display: inline-flex;
  align-items: center;

  &__visual {
    display: inline-flex;
    align-items: center;
    min-width: 0;
    gap: 0.12em;
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  }

  /* HUD 终端提示符与方括号：红色硬边读数语言 */
  &__prompt,
  &__bracket {
    flex: none;
    color: var(--hud-red);
    font-weight: 700;
  }

  &__text {
    color: var(--hud-typed-color);
    font-family: var(--hud-font);
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.02em;
  }

  /* 终端光标：CSS 绘制的硬边竖条，steps() 硬闪而非字符 | 的淡入淡出 */
  &__cursor {
    flex: none;
    width: 0.08em;
    min-width: 2px;
    height: 1em;
    background: var(--hud-red);
    animation: typed-blink 1.06s steps(1, end) infinite;
  }

  /* 屏幕阅读器可见、视觉隐藏 */
  &__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

@keyframes typed-blink {
  0%,
  49.99% {
    opacity: 1;
  }
  50%,
  100% {
    opacity: 0;
  }
}

@media (max-width: 767px) {
  .typed {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .typed__cursor {
    animation: none;
  }
}
</style>
