<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { renderMarkdown } from '@/utils/markdown';
import { copyText } from '@/utils';

/**
 * MD —— Markdown 正文
 *
 * 对齐源站的几个交互：
 *   - 代码块带行号，超过 10 行默认折叠，可展开 / 收起
 *   - 图片点击打开画廊预览，支持左右切换整篇文章的图片
 */
const props = defineProps<{ content?: string }>();

const html = computed(() => renderMarkdown(props.content ?? ''));

const wrapperRef = ref<HTMLElement | null>(null);
const previewList = ref<string[]>([]);
const previewIndex = ref(-1);

const previewSrc = computed(() => previewList.value[previewIndex.value] ?? '');

function openPreview(img: HTMLImageElement) {
  const all = Array.from(wrapperRef.value?.querySelectorAll<HTMLImageElement>('img.md-image') ?? []);
  const urls = all.map((i) => i.currentSrc || i.src).filter(Boolean);
  if (!urls.length) return;
  const idx = all.indexOf(img);
  previewList.value = urls;
  previewIndex.value = idx >= 0 ? idx : 0;
}

function closePreview() {
  previewList.value = [];
  previewIndex.value = -1;
}

function step(delta: number) {
  const len = previewList.value.length;
  if (len < 2) return;
  previewIndex.value = (previewIndex.value + delta + len) % len;
}

function onClick(e: MouseEvent) {
  const target = e.target as HTMLElement;

  /* 复制代码 */
  const copyBtn = target.closest('.code-block__copy') as HTMLElement | null;
  if (copyBtn) {
    const code = decodeURIComponent(copyBtn.dataset.code ?? '');
    void copyText(code).then((ok) => {
      const label = copyBtn.querySelector('span');
      if (!label) return;
      label.textContent = ok ? '已复制' : '失败';
      window.setTimeout(() => (label.textContent = '复制'), 1500);
    });
    return;
  }

  /* 展开 / 收起代码 */
  const toggle = target.closest('.code-block__toggle') as HTMLElement | null;
  if (toggle) {
    const block = toggle.closest('.code-block') as HTMLElement | null;
    if (!block) return;
    const collapsed = block.classList.toggle('is-collapsed');
    toggle.textContent = collapsed ? `展开代码 (${block.dataset.lines} 行)` : '收起代码';
    return;
  }

  /* 图片预览 */
  const img = target.closest('img.md-image') as HTMLImageElement | null;
  if (img) {
    e.preventDefault();
    openPreview(img);
  }
}

function onKey(e: KeyboardEvent) {
  if (!previewSrc.value) return;
  if (e.key === 'Escape') closePreview();
  else if (e.key === 'ArrowLeft') step(-1);
  else if (e.key === 'ArrowRight') step(1);
}

/** 预览打开时锁住背景滚动 */
watch(previewSrc, (val) => {
  document.body.style.overflow = val ? 'hidden' : '';
});

onMounted(() => {
  wrapperRef.value?.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
});

onBeforeUnmount(() => {
  wrapperRef.value?.removeEventListener('click', onClick);
  window.removeEventListener('keydown', onKey);
  document.body.style.overflow = '';
});
</script>

<template>
  <div ref="wrapperRef" class="md-body" v-html="html" />

  <Teleport to="body">
    <Transition name="md-fade">
      <div v-if="previewSrc" class="md-preview" @click.self="closePreview">
        <button
          v-if="previewList.length > 1"
          type="button"
          class="md-preview__nav md-preview__nav--prev"
          aria-label="上一张"
          @click.stop="step(-1)"
        >
          ‹
        </button>

        <img :src="previewSrc" alt="预览图片" class="md-preview__img" />

        <button
          v-if="previewList.length > 1"
          type="button"
          class="md-preview__nav md-preview__nav--next"
          aria-label="下一张"
          @click.stop="step(1)"
        >
          ›
        </button>

        <button type="button" class="md-preview__close" aria-label="关闭" @click.stop="closePreview">×</button>

        <div v-if="previewList.length > 1" class="md-preview__count">
          {{ previewIndex + 1 }} / {{ previewList.length }}
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss">
.md-body {
  font-size: 15.5px;
  line-height: 1.9;
  color: var(--hud-text);
  word-break: break-word;
  font-family: var(--hud-font);

  p {
    margin: 1rem 0;
  }

  h1,
  h2,
  h3,
  h4 {
    position: relative;
    margin: 1.8rem 0 1rem;
    font-weight: 700;
    line-height: 1.4;
    letter-spacing: 0.03em;
    color: var(--hud-white);
    scroll-margin-top: 80px;
  }

  /* h2 走终端方括号标题语言，红色方块前缀替代旧圆角左边框 */
  h2 {
    padding-left: 0;
    font-size: 1.3rem;

    &::before {
      content: '[ ';
      color: var(--hud-red);
      font-family: 'SFMono-Regular', Consolas, monospace;
      font-weight: 400;
    }
    &::after {
      content: ' ]';
      color: var(--hud-red);
      font-family: 'SFMono-Regular', Consolas, monospace;
      font-weight: 400;
    }
  }

  h1 {
    font-size: 1.7rem;
  }
  h3 {
    font-size: 1.18rem;
  }
  h4 {
    font-size: 1.05rem;
  }

  a {
    color: var(--hud-link);
    text-decoration: underline;
    text-underline-offset: 3px;

    &:hover {
      color: var(--hud-link-hover);
    }
  }

  ul,
  ol {
    margin: 1rem 0;
    padding-left: 1.4rem;
  }

  ul li {
    list-style: disc;
    margin: 0.35rem 0;
  }

  ol li {
    list-style: decimal;
    margin: 0.35rem 0;
  }

  blockquote {
    margin: 1.2rem 0;
    padding: 0.9rem 1.1rem;
    border-left: 3px solid var(--hud-red);
    background-color: var(--hud-panel-2);
    color: var(--hud-sub);

    p {
      margin: 0.3rem 0;
    }
  }

  hr {
    margin: 2rem 0;
    border: none;
    border-top: 1px solid var(--hud-line);
  }

  /* ---------------- 数据表：HUD 终端框架 ---------------- */
  .md-table {
    margin: 1.5rem 0;
    border: 1px solid var(--hud-line-2);
    background-color: var(--hud-panel);

    /* 终端读数条：红方块 + 中文 + 英文标识 + 行列计数 */
    &__bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      border-bottom: 1px solid var(--hud-line-2);
      background-color: var(--hud-panel-2);
      font-family: 'SFMono-Regular', Consolas, monospace;
    }

    &__square {
      flex: none;
      width: 8px;
      height: 8px;
      background-color: var(--hud-red);
    }

    &__cn {
      font-family: var(--hud-font);
      font-size: 12px;
      font-weight: 600;
      color: var(--hud-white);
      letter-spacing: 0.04em;
    }

    &__en {
      font-size: 10px;
      letter-spacing: 0.1em;
      color: var(--hud-sub);
    }

    &__meta {
      margin-left: auto;
      font-size: 11px;
      letter-spacing: 0.08em;
      color: var(--hud-red);
      font-variant-numeric: tabular-nums;
    }

    /* 窄屏横向滚动，避免挤压列宽 */
    &__scroll {
      overflow-x: auto;
    }

    table {
      width: 100%;
      min-width: 480px;
      margin: 0;
      border: none;
      border-collapse: collapse;
      font-size: 13px;
      counter-reset: md-row;

      th,
      td {
        padding: 9px 14px;
        border-right: 1px solid var(--hud-line);
        border-bottom: 1px solid var(--hud-line);
        text-align: left;
        vertical-align: top;
        overflow-wrap: anywhere;

        &:last-child {
          border-right: none;
        }
      }

      /* 表头：主题红文字 + 等宽读数 + 顶部红标尺 */
      thead th {
        position: relative;
        padding-top: 11px;
        background-color: var(--hud-panel-2);
        font-family: 'SFMono-Regular', Consolas, monospace;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.08em;
        color: var(--hud-red);
        white-space: nowrap;

        &::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2px;
          background-color: var(--hud-red);
        }
      }

      tbody tr {
        counter-increment: md-row;
        transition: background-color 0.15s;

        &:hover {
          background-color: var(--hud-panel-2);
        }

        &:last-child td {
          border-bottom: none;
        }
      }

      /* 行号 gutter：注入第一列，01 / 02 / … 红色等宽 */
      tbody tr td:first-child::before {
        content: counter(md-row, decimal-leading-zero);
        display: inline-block;
        min-width: 1.8em;
        margin-right: 12px;
        padding-right: 10px;
        border-right: 1px solid var(--hud-line-2);
        font-family: 'SFMono-Regular', Consolas, monospace;
        font-size: 11px;
        color: var(--hud-red);
        font-variant-numeric: tabular-nums;
        user-select: none;
      }
    }
  }

  strong {
    font-weight: 700;
    color: var(--hud-white);
  }

  img.md-image {
    display: block;
    max-width: 100%;
    margin: 1.4rem auto;
    border: 1px solid var(--hud-line);
    cursor: zoom-in;
  }

  :not(pre) > code {
    padding: 1px 5px;
    border: 1px solid var(--hud-line-2);
    font-size: 0.88em;
    color: var(--hud-red);
    background-color: var(--hud-inline-code);
    font-family: 'JetBrains Mono', Consolas, Monaco, monospace;
  }

  /* ---------------- 代码块 ---------------- */
  .code-block {
    position: relative;
    margin: 1.4rem 0;
    border: 1px solid var(--hud-line-2);
    background-color: var(--hud-code-bg);

    &__bar {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 12px;
      background-color: var(--hud-panel-2);
      border-bottom: 1px solid var(--hud-line-2);
    }

    /* HUD 终端读数：红方块 + // 语言标识（不保留 mac 圆点 DOM） */
    &__dots {
      flex: none;
      width: 9px;
      height: 9px;
      background: var(--hud-red);
    }

    &__lang {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.12em;
      color: var(--hud-sub);
      font-family: 'SFMono-Regular', Consolas, monospace;

      &::before {
        content: '// ';
        color: var(--hud-red);
      }
    }

    &__copy {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      margin-left: auto;
      padding: 3px 8px;
      border: 1px solid var(--hud-line-2);
      font-size: 11px;
      line-height: 1.4;
      color: var(--hud-sub);
      background-color: transparent;
      font-family: 'SFMono-Regular', Consolas, monospace;
      transition: color 0.2s, border-color 0.2s;

      &::before { content: '['; }
      &::after { content: ']'; }

      &:hover {
        color: var(--hud-red);
        border-color: var(--hud-red);
      }
    }

    &__pre {
      margin: 0;
      overflow-x: auto;

      code {
        display: block;
        font-size: 13px;
        line-height: 1.75;
        font-family: 'JetBrains Mono', Consolas, Monaco, monospace;
        background: transparent !important;
        color: var(--hud-text);
        padding: 0;
      }
    }

    /* 行号栏：终端 gutter，右侧 1px 分隔线随主题走 */
    .code-line {
      display: flex;
      /* 长代码折行，避免溢出产生横向滚动 */
      white-space: pre-wrap;
      overflow-wrap: break-word;

      &:hover {
        background-color: var(--hud-panel-2);
      }
    }

    .code-line__no {
      flex: 0 0 auto;
      box-sizing: border-box;
      width: 4em;
      padding: 0 12px;
      border-right: 1px solid var(--hud-line-2);
      text-align: right;
      color: var(--hud-code-muted);
      background-color: var(--hud-panel-2);
      user-select: none;
      font-variant-numeric: tabular-nums;
    }

    .code-line__content {
      flex: 1 1 auto;
      min-width: 0;
      padding: 0 16px 0 14px;
      white-space: pre-wrap;
      overflow-wrap: break-word;
      word-break: break-word;
    }

    /* 长代码折叠 */
    &.is-collapsed {
      .code-block__pre {
        max-height: 240px;
        overflow: hidden;
      }

      &::after {
        content: '';
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 72px;
        pointer-events: none;
        background: linear-gradient(to top, var(--hud-code-bg) 12%, transparent);
      }
    }

    &__toggle {
      position: relative;
      z-index: 1;
      display: block;
      width: 100%;
      padding: 9px 12px;
      border-top: 1px solid var(--hud-line-2);
      font-size: 11.5px;
      letter-spacing: 0.06em;
      color: var(--hud-sub);
      background-color: var(--hud-panel-2);
      font-family: 'SFMono-Regular', Consolas, monospace;
      cursor: pointer;
      transition: color 0.2s, background-color 0.2s;

      &::before { content: '['; }
      &::after { content: ']'; }

      &:hover {
        color: var(--hud-red);
      }
    }
  }
}

/* ---------------- 图片预览 ---------------- */
.md-preview {
  position: fixed;
  inset: 0;
  z-index: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background-color: rgb(0 0 0 / 86%);

  &__img {
    max-width: 92vw;
    max-height: 88vh;
    border: 1px solid var(--hud-line-2);
    object-fit: contain;
  }

  &__nav {
    position: absolute;
    top: 50%;
    translate: 0 -50%;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    border: 1px solid rgb(255 255 255 / 35%);
    font-size: 30px;
    line-height: 1;
    color: #fff;
    background-color: rgb(0 0 0 / 45%);
    cursor: pointer;
    transition: border-color 0.2s, color 0.2s;

    &:hover {
      border-color: var(--hud-red);
      color: var(--hud-red);
    }

    &--prev {
      left: 18px;
    }

    &--next {
      right: 18px;
    }
  }

  &__close {
    position: absolute;
    top: 18px;
    right: 22px;
    font-size: 28px;
    line-height: 1;
    color: rgb(255 255 255 / 80%);
    cursor: pointer;

    &:hover {
      color: #fff;
    }
  }

  &__count {
    position: absolute;
    bottom: 26px;
    left: 50%;
    translate: -50% 0;
    font-size: 13px;
    color: rgb(255 255 255 / 70%);
    font-variant-numeric: tabular-nums;
  }
}

.md-fade-enter-active,
.md-fade-leave-active {
  transition: opacity 0.25s;
}
.md-fade-enter-from,
.md-fade-leave-to {
  opacity: 0;
}
</style>
