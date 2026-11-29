<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed, ref } from 'vue';
import { albumList, getPhotos } from '@/data';
import { dayFormat } from '@/utils/dayFormat';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import LoadMore from '@/components/common/LoadMore.vue';
import EmptyState from '@/components/common/EmptyState.vue';

const pad = (n: number) => String(n).padStart(2, '0');

/** 当前打开的相册（null = 展示相册列表） */
const activeAlbumId = ref<string | null>(null);
const activeAlbum = computed(() => albumList.find((a) => a.id === activeAlbumId.value) ?? null);
const activeAlbumIndex = computed(() => albumList.findIndex((a) => a.id === activeAlbumId.value) + 1);

const photos = computed(() => (activeAlbumId.value ? getPhotos(activeAlbumId.value) : []));

/** 加载更多 */
const loaded = ref(12);
const visiblePhotos = computed(() => photos.value.slice(0, loaded.value));
const hasMore = computed(() => loaded.value < photos.value.length);

function openAlbum(id: string) {
  activeAlbumId.value = id;
  loaded.value = 12;
}
function backToGallery() {
  activeAlbumId.value = null;
  loaded.value = 12;
}

/* 图片预览 */
const preview = ref<{ src: string; title: string; index: number } | null>(null);
function openPreview(url: string, title: string, index: number) {
  preview.value = { src: url, title, index };
}

useSection('site/album');
</script>

<template>
  <div>
    <PageHeroHeader
      :title="activeAlbum ? activeAlbum.name : '相册'"
      :subtitle="activeAlbum?.description || '记录生活中的每一帧画面'"
    >
      <template #extra>
        <div class="album-hero__extra">
          <button v-if="activeAlbum" class="album-back" @click="backToGallery">
            <AppIcon name="arrow-left" :size="12" />
            <span>[ 返回相册列表 ]</span>
          </button>
          <p class="album-hero__count">
            <span class="album-hero__id">// {{ activeAlbum ? `ALBUM_${pad(activeAlbumIndex)}` : 'ALBUM_INDEX' }}</span>
            <span v-if="activeAlbum">[ {{ pad(photos.length) }} FRAMES ]</span>
            <span v-else>[ {{ pad(albumList.length) }} ALBUMS ]</span>
          </p>
        </div>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--narrow">
        <!-- 相册列表 -->
        <EmptyState v-if="!activeAlbum && !albumList.length" text="暂无相册" hint="在后台创建相册后展示" />
        <div v-else-if="!activeAlbum" class="album-grid">
          <button
            v-for="(album, index) in albumList"
            :key="album.id"
            v-reveal="{ delay: (index % 3) * 70 }"
            class="album-card hud-frame"
            @click="openAlbum(album.id)"
          >
            <img :src="album.cover" :alt="album.name" loading="lazy" class="album-card__img" />
            <span class="album-card__no">[ {{ pad(index + 1) }} ]</span>
            <span class="album-card__view" aria-hidden="true"><AppIcon name="arrow-up-right" :size="12" /></span>
            <div class="album-card__info">
              <p class="album-card__name">{{ album.name }}</p>
              <p class="album-card__meta">
                <AppIcon name="ri-image-2-line" :size="11" />
                <span>{{ pad(album.photoCount ?? 0) }} 张</span>
                <span class="album-card__date">{{ album.createTime }}</span>
              </p>
            </div>
          </button>
        </div>

        <!-- 相册详情 -->
        <template v-else>
          <EmptyState v-if="!photos.length" text="相册暂无照片" hint="上传照片后展示" />
          <template v-else>
          <div class="photo-columns">
            <button
              v-for="(photo, index) in visiblePhotos"
              :key="photo.id"
              v-reveal="{ delay: (index % 12) * 25 }"
              class="photo-item hud-frame"
              :style="{ aspectRatio: `${photo.width} / ${photo.height}` }"
              @click="openPreview(photo.url, photo.title ?? '', index + 1)"
            >
              <img :src="photo.url" :alt="photo.title" loading="lazy" class="photo-item__img" />
              <span class="photo-item__no">[ {{ pad(index + 1) }} ]</span>
              <span class="photo-item__zoom" aria-hidden="true"><AppIcon name="magnifying-glass-plus" :size="16" /></span>
            </button>
          </div>

          <div v-if="hasMore" class="mt-8 flex justify-center">
            <LoadMore @click="loaded += 12" />
          </div>
          </template>
        </template>
      </div>
    </div>

    <!-- 预览：HUD 终端窗口 -->
    <Teleport to="body">
      <Transition name="preview-fade">
        <div
          v-if="preview"
          class="preview"
          role="dialog"
          aria-modal="true"
          :aria-label="preview.title || '图片预览'"
          @click="preview = null"
        >
          <div class="preview__frame" @click.stop>
            <header class="preview__bar">
              <span class="preview__id">// PREVIEW_{{ pad(preview.index) }}</span>
              <span class="preview__title">{{ preview.title }}</span>
              <button class="preview__close" aria-label="关闭预览" @click="preview = null">
                <AppIcon name="xmark" :size="14" />
              </button>
            </header>
            <div class="preview__stage">
              <img :src="preview.src" :alt="preview.title" class="preview__img" @click.stop />
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
.album-hero {
  &__extra {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 12px;
  }

  &__count {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    letter-spacing: 0.1em;
    color: var(--hud-sub);
  }

  &__id {
    color: var(--hud-red);
  }
}

.album-back {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 10px;
  border: 1px solid var(--hud-line);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--hud-sub);
  transition: border-color 0.2s ease, color 0.2s ease;

  svg {
    color: var(--hud-red);
  }

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    color: var(--hud-red);
  }
}

.album-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;

  @media (min-width: 1024px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

/* 相册卡：无缩放、无渐变遮罩；信息走底部硬边条，四角角标 + 网格底由 hud-frame 提供 */
.album-card {
  position: relative;
  display: block;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border: 1px solid var(--hud-line);
  color: var(--hud-text);
  font-family: var(--hud-font);
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    background-color: rgb(230 57 70 / 5%);

    .album-card__img {
      filter: brightness(0.78);
    }

    .album-card__view {
      opacity: 1;
    }

    .album-card__name {
      color: var(--hud-red);
    }
  }

  &__img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: filter 0.3s ease;
  }

  &__no {
    position: absolute;
    top: 10px;
    left: 10px;
    z-index: 3;
    padding: 3px 7px;
    background: var(--hud-red);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #fff;
  }

  &__view {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 3;
    display: inline-flex;
    width: 28px;
    height: 28px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-red);
    background: var(--hud-red);
    color: #fff;
    opacity: 0;
    transition: opacity 0.25s ease;
  }

  &__info {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 3;
    padding: 11px 14px;
    border-top: 1px solid var(--hud-red);
    background: rgb(12 12 14 / 88%);
    text-align: left;
  }

  &__name {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.04em;
    line-height: 1.35;
    color: #fff;
    transition: color 0.2s ease;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-top: 4px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: rgb(255 255 255 / 70%);

    svg {
      color: var(--hud-red);
    }
  }

  &__date {
    margin-left: auto;
    color: rgb(255 255 255 / 50%);
  }
}

/* 照片墙：瀑布流。hover 只做角标/红边反馈，不缩放图片 */
.photo-columns {
  column-count: 2;
  column-gap: 14px;

  @media (min-width: 640px) {
    column-count: 3;
  }

  @media (min-width: 1024px) {
    column-count: 4;
  }
}

.photo-item {
  position: relative;
  display: block;
  width: 100%;
  margin-bottom: 14px;
  overflow: hidden;
  border: 1px solid var(--hud-line);
  break-inside: avoid;
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    border-color: var(--hud-red);
    background-color: rgb(230 57 70 / 5%);

    .photo-item__img {
      filter: brightness(0.8);
    }

    .photo-item__zoom {
      opacity: 1;
    }
  }

  &__img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: filter 0.3s ease;
  }

  &__no {
    position: absolute;
    top: 8px;
    left: 8px;
    z-index: 3;
    padding: 2px 6px;
    background: rgb(12 12 14 / 82%);
    border: 1px solid var(--hud-red);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    color: var(--hud-red);
  }

  &__zoom {
    position: absolute;
    right: 8px;
    bottom: 8px;
    z-index: 3;
    display: inline-flex;
    width: 32px;
    height: 32px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--hud-red);
    background: var(--hud-red);
    color: #fff;
    opacity: 0;
    transition: opacity 0.25s ease;
  }
}

/* 预览：终端窗口，固定深色底不随主题反转（图片查看场景） */
.preview {
  position: fixed;
  z-index: 600;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgb(0 0 0 / 90%);
}

.preview__frame {
  position: relative;
  width: min(92vw, 1100px);
  max-height: 92vh;
  border: 1px solid #e63946;
  background: #0c0c0e;
  font-family: var(--hud-font);
  display: flex;
  flex-direction: column;

  &::before {
    content: '';
    position: absolute;
    z-index: 2;
    inset: 4px;
    pointer-events: none;
    background:
      linear-gradient(#e63946, #e63946) top left / 10px 2px no-repeat,
      linear-gradient(#e63946, #e63946) top left / 2px 10px no-repeat,
      linear-gradient(#e63946, #e63946) top right / 10px 2px no-repeat,
      linear-gradient(#e63946, #e63946) top right / 2px 10px no-repeat,
      linear-gradient(#e63946, #e63946) bottom left / 10px 2px no-repeat,
      linear-gradient(#e63946, #e63946) bottom left / 2px 10px no-repeat,
      linear-gradient(#e63946, #e63946) bottom right / 10px 2px no-repeat,
      linear-gradient(#e63946, #e63946) bottom right / 2px 10px no-repeat;
  }
}

.preview__bar {
  display: flex;
  flex: none;
  align-items: center;
  gap: 14px;
  padding: 12px 16px;
  border-bottom: 1px solid #26282d;
}

.preview__id {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #e63946;
  white-space: nowrap;
}

.preview__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  color: #e8e8e8;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preview__close {
  display: inline-flex;
  flex: none;
  width: 30px;
  height: 30px;
  align-items: center;
  justify-content: center;
  border: 1px solid #e63946;
  color: #e63946;
  transition: color 0.2s ease, background-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    background: #e63946;
    color: #fff;
  }
}

.preview__stage {
  display: flex;
  min-height: 0;
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: 24px;
  overflow: auto;
}

.preview__img {
  max-height: calc(92vh - 130px);
  max-width: 100%;
  object-fit: contain;
}

.preview-fade-enter-active,
.preview-fade-leave-active {
  transition: opacity 0.2s ease;
}
.preview-fade-enter-from,
.preview-fade-leave-to {
  opacity: 0;
}

@media (max-width: 767px) {
  .album-grid {
    gap: 12px;
  }

  .album-card__name {
    font-size: 13px;
  }

  .photo-columns {
    column-gap: 10px;
  }

  .photo-item {
    margin-bottom: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .album-card,
  .album-card__img,
  .album-card__view,
  .album-card__name,
  .album-back,
  .photo-item,
  .photo-item__img,
  .photo-item__zoom,
  .preview__close,
  .preview-fade-enter-active,
  .preview-fade-leave-active {
    transition: none;
  }
}
</style>
