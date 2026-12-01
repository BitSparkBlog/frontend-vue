<script setup lang="ts">
import { onMounted, ref } from 'vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AppIcon from '@/components/common/AppIcon.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import {
  deleteGuestAvatarRequest,
  fetchGuestAvatarsRequest,
  uploadGuestAvatarsRequest,
  type GuestAvatar,
} from '@/api/site';

const { show } = useAdminToast();
const avatars = ref<GuestAvatar[]>([]);
const loading = ref(false);
const uploading = ref(false);
const removingId = ref('');
const pad = (n: number) => String(n).padStart(2, '0');

async function load() {
  loading.value = true;
  try {
    const result = await fetchGuestAvatarsRequest();
    avatars.value = result.list;
  } catch (error) {
    show(error instanceof Error ? error.message : '头像库加载失败');
  } finally {
    loading.value = false;
  }
}

onMounted(load);

async function onFilesChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  input.value = '';
  if (!files.length) return;
  if (files.length > 50) {
    show('单次最多上传 50 张头像');
    return;
  }

  uploading.value = true;
  try {
    const result = await uploadGuestAvatarsRequest(files);
    avatars.value = result.list;
    const skipped = result.errors.length ? `，跳过 ${result.errors.length} 张` : '';
    show(`已上传 ${result.added} 张头像${skipped}`);
  } catch (error) {
    show(error instanceof Error ? error.message : '上传失败');
  } finally {
    uploading.value = false;
  }
}

async function remove(item: GuestAvatar) {
  if (removingId.value) return;
  removingId.value = item.id;
  try {
    await deleteGuestAvatarRequest(item.id);
    avatars.value = avatars.value.filter((avatar) => avatar.id !== item.id);
    show('头像已移除');
  } catch (error) {
    show(error instanceof Error ? error.message : '删除失败');
  } finally {
    removingId.value = '';
  }
}
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// SITE_MODULE [ GUEST_AVATARS ]</p>
        <h1 class="admin-page__title">随机头像库</h1>
        <p class="admin-page__desc">批量上传头像，访客发表评论与留言时自动随机使用</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ pad(avatars.length) }} ] AVATARS</span>
      </div>
    </header>

    <AdminPanel title="头像列表" en="AVATAR_POOL" :count="avatars.length">
      <template #actions>
        <button class="admin-btn admin-btn--sm" type="button" :disabled="loading" @click="load">
          <AppIcon name="ri-refresh-line" :size="13" /> 刷新
        </button>
      </template>

      <div class="avatar-library__upload">
        <label class="admin-btn admin-btn--sm avatar-library__trigger">
          <AppIcon name="ri-image-add-line" :size="14" />
          {{ uploading ? '上传中…' : '批量上传头像' }}
          <input
            class="avatar-library__input"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            :disabled="uploading"
            @change="onFilesChange"
          />
        </label>
        <span class="avatar-library__hint">
          单次最多 50 张，单张不超过 2MB；JPG / PNG 自动转 WebP 存储
        </span>
      </div>

      <EmptyState
        v-if="!avatars.length && !loading"
        compact
        text="头像库为空"
        hint="批量上传后访客将随机使用"
      />

      <div v-else class="avatar-library__grid">
        <figure v-for="(item, index) in avatars" :key="item.id" class="avatar-library__item">
          <span class="avatar-library__no">[ {{ pad(index + 1) }} ]</span>
          <img :src="item.url" alt="" class="avatar-library__img" loading="lazy" />
          <button
            class="avatar-library__remove"
            type="button"
            :disabled="removingId === item.id"
            :aria-label="`删除头像 ${index + 1}`"
            @click="remove(item)"
          >
            <AppIcon name="ri-delete-bin-line" :size="13" />
          </button>
        </figure>
      </div>
    </AdminPanel>
  </div>
</template>

<style scoped lang="scss">
.avatar-library {
  &__upload {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
  }

  &__trigger {
    position: relative;
    flex: none;
    overflow: hidden;
  }

  &__input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }

  &__hint {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-sub);
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
    gap: 12px;
  }

  &__item {
    position: relative;
    margin: 0;
    padding: 8px;
    border: 1px solid var(--hud-line);
    background: var(--hud-panel);
  }

  &__no {
    display: block;
    margin-bottom: 6px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-red);
  }

  &__img {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
    border: 1px solid var(--hud-line);
    background: var(--hud-media-fallback);
  }

  &__remove {
    position: absolute;
    top: 6px;
    right: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border: 1px solid var(--hud-line);
    background: var(--hud-panel-2);
    color: var(--hud-sub);
    cursor: pointer;

    &:hover,
    &:focus-visible {
      border-color: var(--hud-red);
      color: var(--hud-red);
    }

    &:focus-visible {
      outline: 1px solid var(--hud-red);
      outline-offset: 2px;
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }
}
</style>
