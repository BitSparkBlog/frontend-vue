<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { webConfig } from '@/data';
import { generateArticlePoster } from '@/utils/poster';
import { copyText } from '@/utils';
import DotsLoader from '../common/DotsLoader.vue';

/**
 * ArticleShare —— 分享按钮 + 海报弹窗
 *
 * 对齐源站 ArticleSharePoster：点开即生成一张竖向海报（封面 + 标题 +
 * 摘要 + 元信息），弹窗里可预览、下载、复制文章链接。
 */
const props = defineProps<{
  articleId: string;
  title: string;
  description?: string;
  cover?: string;
  createTime?: string;
  view?: number;
  likeCount?: number;
  shareCount?: number;
}>();

const emit = defineEmits<{ (e: 'share'): void }>();

const open = ref(false);
const loading = ref(false);
const posterUrl = ref('');
const copied = ref(false);

const articleUrl = computed(() =>
  typeof window === 'undefined' ? '' : `${window.location.origin}/article/${props.articleId}`,
);

const siteName = computed(() => webConfig.title || webConfig.name);

async function build() {
  loading.value = true;
  posterUrl.value = '';
  try {
    posterUrl.value = await generateArticlePoster({
      title: props.title,
      description: props.description || props.title,
      cover: props.cover,
      siteName: siteName.value,
      siteUrl: typeof window === 'undefined' ? '' : window.location.origin,
      createTime: props.createTime ? String(props.createTime).slice(0, 10) : undefined,
      view: props.view,
      likeCount: props.likeCount,
    });
  } catch {
    open.value = false;
  } finally {
    loading.value = false;
  }
}

function handleOpen() {
  emit('share');
  open.value = true;
  void build();
}

function close() {
  open.value = false;
}

function download() {
  if (!posterUrl.value) return;
  const link = document.createElement('a');
  link.download = `${props.title.slice(0, 20)}-分享海报.png`;
  link.href = posterUrl.value;
  link.click();
}

async function copyLink() {
  copied.value = await copyText(articleUrl.value);
  window.setTimeout(() => (copied.value = false), 1600);
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') close();
}

window.addEventListener('keydown', onKey);
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <button type="button" class="as-trigger" aria-label="生成分享海报" @click="handleOpen">
    <AppIcon
      :name="open ? 'ri-share-forward-fill' : 'ri-share-forward-line'"
      :size="18"
      class="as-trigger__icon"
    />
    <span v-if="typeof shareCount === 'number'" class="as-trigger__count">{{ shareCount }}</span>
  </button>

  <Teleport to="body">
    <Transition name="as-fade">
      <div v-if="open" class="as-mask" @click.self="close">
        <div class="as-dialog" role="dialog" aria-label="分享海报">
          <header class="as-dialog__head">
            <span>分享海报</span>
            <button type="button" class="as-dialog__close" aria-label="关闭" @click="close">
              <AppIcon name="close" :size="18" />
            </button>
          </header>

          <div class="as-dialog__body">
            <div v-if="loading" class="as-loading">
              <DotsLoader text="正在生成海报…" />
            </div>
            <div v-else-if="posterUrl" class="as-poster">
              <img :src="posterUrl" alt="文章分享海报" />
              <p class="as-poster__tip">长按或下载保存，分享给好友吧</p>
            </div>
          </div>

          <footer class="as-dialog__foot">
            <button type="button" class="as-btn" @click="close">关闭</button>
            <button type="button" class="as-btn" :disabled="loading" @click="copyLink">
              <AppIcon name="link" :size="15" />
              {{ copied ? '链接已复制' : '复制链接' }}
            </button>
            <button type="button" class="as-btn as-btn--primary" :disabled="loading || !posterUrl" @click="download">
              <AppIcon name="download-line" :size="15" />
              下载海报
            </button>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
.as-trigger {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 600;
  color: var(--hud-sub);
  cursor: pointer;
  transition: color 0.2s, background-color 0.2s;

  &:hover,
  &:focus-visible {
    outline: none;
    color: var(--hud-red);
    background-color: rgb(230 57 70 / 8%);
  }

  &__icon {
    color: var(--hud-red);
  }

  &__count {
    font-variant-numeric: tabular-nums;
  }
}

.as-mask {
  position: fixed;
  inset: 0;
  z-index: 500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background-color: rgb(0 0 0 / 65%);
}

.as-dialog {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 540px;
  max-height: 90vh;
  border: 1px solid var(--hud-line);
  overflow: hidden;
  background-color: var(--hud-panel);
  font-family: var(--hud-font);

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 18px;
    border-bottom: 1px solid var(--hud-line);
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: var(--hud-white);
  }

  &__close {
    display: inline-flex;
    padding: 4px;
    color: var(--hud-sub);

    &:hover {
      color: var(--hud-red);
    }
  }

  &__body {
    flex: 1;
    min-height: 260px;
    overflow-y: auto;
    padding: 16px;
  }

  &__foot {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    padding: 12px 16px;
    border-top: 1px solid var(--hud-line);
  }
}

.as-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 64px 0;
}

.as-poster {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;

  img {
    width: 100%;
    border: 1px solid var(--hud-line);
    object-fit: contain;
  }

  &__tip {
    font-size: 12px;
    color: var(--hud-sub);
  }
}

.as-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border: 1px solid var(--hud-line);
  font-size: 13px;
  color: var(--hud-sub);
  background-color: transparent;
  transition: color 0.2s, border-color 0.2s, background-color 0.2s;

  &:hover:not(:disabled) {
    border-color: var(--hud-red);
    color: var(--hud-red);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &--primary {
    border-color: var(--hud-red);
    color: #fff;
    background-color: var(--hud-red);

    &:hover:not(:disabled) {
      color: #fff;
      background-color: transparent;
    }
  }
}

.as-fade-enter-active,
.as-fade-leave-active {
  transition: opacity 0.2s;
}
.as-fade-enter-from,
.as-fade-leave-to {
  opacity: 0;
}
</style>
