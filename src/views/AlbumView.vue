<script setup lang="ts">
import { computed, ref } from 'vue';
import { albumList, getPhotos } from '@/mock';
import { dayFormat } from '@/utils/dayFormat';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import FaIcon from '@/components/common/FaIcon.vue';
import LoadMore from '@/components/common/LoadMore.vue';

/** 当前打开的相册（null = 展示相册列表） */
const activeAlbumId = ref<number | null>(null);
const activeAlbum = computed(() => albumList.find((a) => a.id === activeAlbumId.value) ?? null);

const photos = computed(() => (activeAlbumId.value ? getPhotos(activeAlbumId.value) : []));

/** 加载更多 */
const loaded = ref(12);
const visiblePhotos = computed(() => photos.value.slice(0, loaded.value));
const hasMore = computed(() => loaded.value < photos.value.length);

function openAlbum(id: number) {
  activeAlbumId.value = id;
  loaded.value = 12;
  window.scrollTo({ top: 240, behavior: 'smooth' });
}
function backToGallery() {
  activeAlbumId.value = null;
  loaded.value = 12;
}

/* 图片预览 */
const preview = ref<{ src: string; title: string } | null>(null);
function openPreview(url: string, title: string) {
  preview.value = { src: url, title };
}
</script>

<template>
  <div>
    <PageHeroHeader
      :title="activeAlbum ? activeAlbum.name : '相册'"
      :subtitle="activeAlbum?.description || '记录生活中的每一帧画面'"
    >
      <template #extra>
        <button
          v-if="activeAlbum"
          class="flex items-center gap-2 border border-[var(--hud-line)] px-4 py-1.5 text-xs text-[var(--hud-sub)] transition-all hover:border-[var(--hud-red)] hover:text-[var(--hud-red)]  dark:text-[var(--hud-sub)]"
          @click="backToGallery"
        >
          <FaIcon name="arrow-left" /> 返回相册列表
        </button>
      </template>
    </PageHeroHeader>

    <div class="container-page">
      <div class="page-content page-content--narrow">
        <!-- 相册列表 -->
        <div v-if="!activeAlbum" class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <button
            v-for="(album, index) in albumList"
            :key="album.id"
            v-reveal="{ delay: (index % 3) * 90 }"
            class="album-card"
            @click="openAlbum(album.id)"
          >
            <img :src="album.cover" :alt="album.name" loading="lazy" class="album-card__img" />
            <div class="album-card__mask" />
            <div class="album-card__info">
              <p class="album-card__name">{{ album.name }}</p>
              <p class="album-card__meta">
                <FaIcon name="images" /> {{ album.photoCount }} 张
                <span class="ml-2">{{ dayFormat(album.createTime) }}</span>
              </p>
            </div>
          </button>
        </div>

        <!-- 相册详情 -->
        <template v-else>
          <div class="photo-columns">
            <button
              v-for="photo in visiblePhotos"
              :key="photo.id"
              class="photo-item"
              :style="{ aspectRatio: `${photo.width} / ${photo.height}` }"
              @click="openPreview(photo.url, photo.title)"
            >
              <img :src="photo.url" :alt="photo.title" loading="lazy" class="photo-item__img" />
              <span class="photo-item__overlay">
                <FaIcon name="magnifying-glass-plus" />
              </span>
            </button>
          </div>

          <div v-if="hasMore" class="mt-8 flex justify-center">
            <LoadMore @click="loaded += 12" />
          </div>
        </template>
      </div>
    </div>

    <!-- 预览 -->
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="preview"
          class="fixed inset-0 z-[600] flex flex-col items-center justify-center gap-4 bg-black/85 p-6"
          @click="preview = null"
        >
          <img :src="preview.src" :alt="preview.title" class="max-h-[82vh] max-w-[92vw] object-contain" />
          <p class="text-sm text-white/70">{{ preview.title }}</p>
          <button class="absolute right-6 top-6 text-2xl text-white/80 hover:text-white">
            <FaIcon name="xmark" />
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
.album-card {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: 0;

  &:hover .album-card__img {
    transform: scale(1.08);
  }
}

.album-card__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}

.album-card__mask {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgb(0 0 0 / 78%) 0%, rgb(0 0 0 / 8%) 52%, transparent 100%);
}

.album-card__info {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 16px;
  text-align: left;
  color: #fff;
}

.album-card__name {
  font-size: 16px;
  font-weight: 700;
}

.album-card__meta {
  margin-top: 4px;
  font-size: 11.5px;
  color: rgb(255 255 255 / 78%);
}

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
  border-radius: 0;
  break-inside: avoid;

  &:hover .photo-item__img {
    transform: scale(1.06);
  }

  &:hover .photo-item__overlay {
    opacity: 1;
  }
}

.photo-item__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s;
}

.photo-item__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: #fff;
  background-color: rgb(0 0 0 / 35%);
  opacity: 0;
  transition: opacity 0.3s;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
