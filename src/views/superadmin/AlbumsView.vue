<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { useSyncedRows } from '@/composables/useSyncedRows';
import { computed, reactive, ref } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminPanel from '@/components/admin/AdminPanel.vue';
import AdminModal from '@/components/admin/AdminModal.vue';
import { useAdminToast } from '@/composables/useAdminToast';
import { uploadImageRequest, syncResourceRequest } from '@/api/site';
import { loadSection } from '@/stores/siteState';
import { createUuid, getCover } from '@/utils';
import { adminAlbums, type AdminAlbum } from '@/data/admin';

const { show } = useAdminToast();
const rows = useSyncedRows(adminAlbums);
const keyword = ref('');
const filtered = computed(() => rows.value.filter((r) => !keyword.value || r.name.includes(keyword.value)));

const dialogOpen = ref(false);
const editingId = ref<string | null>(null);
const uploadingCover = ref(false);
const form = reactive({ name: '', desc: '', cover: '', status: 'active' as 'active' | 'hidden' });

function openCreate() {
  editingId.value = null;
  Object.assign(form, { name: '', desc: '', cover: '', status: 'active' });
  dialogOpen.value = true;
}

function openEdit(row: AdminAlbum) {
  editingId.value = row.id;
  Object.assign(form, { name: row.name, desc: row.desc, cover: row.cover ?? '', status: row.status });
  dialogOpen.value = true;
}

async function onCoverChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  uploadingCover.value = true;
  try {
    const result = await uploadImageRequest('album', file);
    form.cover = result.url;
    show('封面已上传');
  } catch (error) {
    show(error instanceof Error ? error.message : '封面上传失败');
  } finally {
    uploadingCover.value = false;
    input.value = '';
  }
}

function save() {
  if (!form.name.trim()) return show('相册名称不能为空');
  const payload = { name: form.name.trim(), desc: form.desc.trim(), cover: form.cover.trim(), status: form.status };
  if (editingId.value !== null) {
    const target = rows.value.find((r) => r.id === editingId.value);
    if (target) Object.assign(target, payload);
    show('相册已更新');
  } else {
    rows.value.unshift({
      id: createUuid(),
      ...payload,
      cover: payload.cover,
      photos: 0,
      date: new Date().toISOString().slice(0, 10),
    });
    show('相册已创建');
  }
  dialogOpen.value = false;
  void persist();
}

function toggle(row: AdminAlbum) {
  row.status = row.status === 'active' ? 'hidden' : 'active';
  show(row.status === 'active' ? '相册已公开' : '相册已隐藏');
  void persist();
}

function remove(row: AdminAlbum) {
  rows.value = rows.value.filter((r) => r.id !== row.id);
  show('相册已删除');
  void persist();
}


async function persist() {
  try {
    const payload = rows.value.map((r) => ({ ...r }));
    await syncResourceRequest('album', payload as Record<string, unknown>[]);
    await Promise.all([loadSection('site', 'album'), loadSection('admin', 'albums')]);
    show('已保存到数据库');
  } catch (error) {
    show(error instanceof Error ? error.message : '保存失败，请重试');
  }
}

useSection('admin/albums');
</script>

<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <p class="admin-page__eyebrow">// SITE_MODULE [ ALBUMS ]</p>
        <h1 class="admin-page__title">相册管理</h1>
        <p class="admin-page__desc">管理相册分组、照片数量与公开状态</p>
      </div>
      <div class="admin-page__stat">
        <span>[ {{ rows.length }} ] ALBUMS</span>
        <span>[ {{ rows.reduce((s, r) => s + r.photos, 0) }} ] FRAMES</span>
      </div>
    </header>

    <AdminPanel title="相册索引" en="ALBUM_INDEX" :count="filtered.length">
      <template #actions>
        <button class="admin-btn admin-btn--sm admin-btn--primary" @click="openCreate">
          <AppIcon name="ri-add-line" :size="13" /> 新建相册
        </button>
      </template>

      <div class="admin-toolbar">
        <div class="admin-toolbar__search">
          <AppIcon name="ri-search-line" :size="14" />
          <input v-model="keyword" class="admin-input" placeholder="搜索相册名称…" />
        </div>
      </div>

      <div class="album-grid">
        <article v-for="(album, i) in filtered" :key="album.id" class="album-card hud-frame">
          <div class="album-card__cover">
            <img :src="album.cover || getCover(`admin-album-${album.id}`, 480, 300)" :alt="album.name" loading="lazy" />
            <span class="album-card__no">[ {{ String(i + 1).padStart(2, '0') }} ]</span>
            <span class="album-card__state" :class="{ 'is-hidden': album.status === 'hidden' }">
              {{ album.status === 'active' ? 'PUBLIC' : 'HIDDEN' }}
            </span>
          </div>
          <div class="album-card__body">
            <div class="album-card__head">
              <h3 class="album-card__name">{{ album.name }}</h3>
              <div class="album-card__actions">
                <button class="admin-btn admin-btn--sm admin-btn--icon" title="编辑" @click="openEdit(album)">
                  <AppIcon name="ri-pencil-line" :size="12" />
                </button>
                <button class="admin-btn admin-btn--sm admin-btn--icon" title="切换状态" @click="toggle(album)">
                  <AppIcon name="ri-toggle-line" :size="12" />
                </button>
                <button class="admin-btn admin-btn--sm admin-btn--icon admin-btn--danger" title="删除" @click="remove(album)">
                  <AppIcon name="ri-delete-bin-line" :size="12" />
                </button>
              </div>
            </div>
            <p class="album-card__desc">{{ album.desc || '—' }}</p>
            <div class="album-card__foot">
              <span>{{ String(album.photos).padStart(2, '0') }} FRAMES</span>
              <span>{{ album.date }}</span>
            </div>
          </div>
        </article>
        <div v-if="filtered.length === 0" class="album-empty">[ NO_ALBUMS ]</div>
      </div>
    </AdminPanel>

    <AdminModal v-model="dialogOpen" :title="editingId ? '编辑相册' : '新建相册'" en="ALBUM_EDITOR">
      <div class="admin-form-grid">
        <label class="admin-field">
          <span class="admin-field__label">NAME / 相册名称 <em>*</em></span>
          <input v-model="form.name" class="admin-input" placeholder="相册名称" />
        </label>
        <label class="admin-field">
          <span class="admin-field__label">STATUS / 状态</span>
          <select v-model="form.status" class="admin-select">
            <option value="active">公开</option>
            <option value="hidden">隐藏</option>
          </select>
        </label>
        <label class="admin-field admin-form-grid--full">
          <span class="admin-field__label">DESC / 描述</span>
          <input v-model="form.desc" class="admin-input" placeholder="一句话描述" />
        </label>
        <div class="admin-field admin-form-grid--full album-cover">
          <span class="admin-field__label">COVER / 相册封面</span>
          <div class="album-cover__row">
            <img v-if="form.cover" :src="form.cover" alt="封面预览" class="album-cover__preview" />
            <span v-else class="album-cover__empty">[ NO_IMAGE ]</span>
            <label class="admin-btn admin-btn--sm">
              <AppIcon name="ri-upload-2-line" :size="12" />
              {{ uploadingCover ? '上传中…' : '上传封面' }}
              <input
                class="album-cover__input"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                :disabled="uploadingCover"
                @change="onCoverChange"
              />
            </label>
          </div>
          <span class="admin-field__hint">原图保存在服务器，访问链接时按系统设置中的水印配置叠加</span>
        </div>
      </div>
      <template #footer>
        <button class="admin-btn" @click="dialogOpen = false">取消</button>
        <button class="admin-btn admin-btn--primary" @click="save">[ 保存 ]</button>
      </template>
    </AdminModal>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/admin-page';

.album-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 14px;
  padding: 14px;
}

.album-card {
  border: 1px solid var(--hud-line-2);
  background-color: var(--hud-panel);
  transition: border-color 0.15s ease;

  &:hover {
    border-color: var(--hud-red);

    .album-card__actions {
      opacity: 1;
    }

    img {
      filter: brightness(0.75);
    }
  }

  &__cover {
    position: relative;
    aspect-ratio: 16 / 10;
    overflow: hidden;
    border-bottom: 1px solid var(--hud-line-2);
    background: var(--hud-panel-2);

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      filter: grayscale(0.35);
      transition: filter 0.2s ease;
    }
  }

  &__no {
    position: absolute;
    top: 8px;
    left: 8px;
    padding: 2px 5px;
    background: var(--hud-red);
    color: #fff;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
  }

  &__state {
    position: absolute;
    right: 8px;
    bottom: 8px;
    padding: 2px 5px;
    border: 1px solid var(--hud-red);
    background: var(--hud-panel);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 8px;
    color: var(--hud-red);

    &.is-hidden {
      border-color: var(--hud-sub);
      color: var(--hud-sub);
    }
  }

  &__body {
    padding: 11px 12px;
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  &__name {
    margin: 0;
    overflow: hidden;
    font-size: 14px;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--hud-white);
  }

  &__actions {
    display: flex;
    flex: none;
    gap: 3px;
    opacity: 0;
    transition: opacity 0.15s ease;
  }

  &__desc {
    margin: 6px 0 0;
    overflow: hidden;
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--hud-sub);
  }

  &__foot {
    display: flex;
    justify-content: space-between;
    margin-top: 12px;
    padding-top: 9px;
    border-top: 1px solid var(--hud-line);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);

    span:first-child {
      color: var(--hud-red);
    }
  }
}

.album-cover {
  &__row {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  &__preview {
    width: 96px;
    height: 60px;
    border: 1px solid var(--hud-line-2);
    object-fit: cover;
  }

  &__empty {
    display: inline-flex;
    width: 96px;
    height: 60px;
    align-items: center;
    justify-content: center;
    border: 1px dashed var(--hud-line-2);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 9px;
    color: var(--hud-sub);
  }

  &__input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }
}

.album-empty {
  grid-column: 1 / -1;
  padding: 40px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  text-align: center;
  color: var(--hud-sub);
}

@media (prefers-reduced-motion: reduce) {
  .album-card,
  .album-card__actions,
  .album-card img {
    transition: none;
  }
}
</style>
