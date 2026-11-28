<script setup lang="ts">
import { computed, ref } from 'vue';
import { friendList, webConfig } from '@/mock';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import FaIcon from '@/components/common/FaIcon.vue';
import { copyText } from '@/utils';

/* ---------------- 磁吸/倾斜卡片 ---------------- */
function onTilt(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement;
  const rect = el.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width - 0.5;
  const y = (e.clientY - rect.top) / rect.height - 0.5;
  el.style.transform = `perspective(800px) rotateY(${x * 16}deg) rotateX(${-y * 16}deg) scale(1.02)`;
}
function resetTilt(e: MouseEvent) {
  (e.currentTarget as HTMLElement).style.transform = '';
}

function onMagnet(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement;
  const rect = el.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width - 0.5;
  const y = (e.clientY - rect.top) / rect.height - 0.5;
  el.style.transform = `translate(${x * 12}px, ${y * 12}px)`;
}
function resetMagnet(e: MouseEvent) {
  (e.currentTarget as HTMLElement).style.transform = '';
}

/* ---------------- 站点信息复制 ---------------- */
const siteInfo = computed(() => [
  { label: '站点名称', value: webConfig.name },
  { label: '站点描述', value: webConfig.subtitle },
  { label: '站点地址', value: 'https://bitspark.dev', link: 'https://bitspark.dev' },
  { label: '头像地址', value: webConfig.avatar, link: webConfig.avatar },
]);

const copiedIndex = ref(-1);
async function copy(value: string, index: number) {
  const ok = await copyText(value);
  if (ok) {
    copiedIndex.value = index;
    setTimeout(() => (copiedIndex.value = -1), 1500);
  }
}

/* ---------------- 申请友链 ---------------- */
const modalOpen = ref(false);
const form = ref({ name: '', url: '', avatar: '', description: '', email: '' });
function submit() {
  if (!form.value.name || !form.value.url) {
    alert('站点名称和地址不能为空');
    return;
  }
  alert('（静态演示）友链申请已记录，实际项目会提交到后端接口。');
  modalOpen.value = false;
  form.value = { name: '', url: '', avatar: '', description: '', email: '' };
}
</script>

<template>
  <div>
    <PageHeroHeader title="友情链接" subtitle="与一群有趣的人同行" />

    <div class="container-page">
      <div class="page-content page-content--narrow">
        <!-- 站长信息（可复制） -->
        <section class="mb-10 border border-[var(--hud-line)] bg-[var(--hud-panel)] p-6  ">
          <h2 class="mb-5 flex items-center gap-2 text-base font-bold text-[var(--hud-white)]">
            <FaIcon name="id-card" class="text-[var(--hud-red)]" /> 本站信息
          </h2>
          <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div v-for="(item, index) in siteInfo" :key="item.label" class="info-row">
              <span class="info-row__label">{{ item.label }}</span>
              <span class="info-row__value" :title="item.value">{{ item.value }}</span>
              <button class="info-row__copy" :class="{ 'info-row__copy--done': copiedIndex === index }" @click="copy(item.value, index)">
                <FaIcon :name="copiedIndex === index ? 'check' : 'copy'" />
              </button>
            </div>
          </div>

          <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p class="text-xs text-[var(--hud-sub)]">如需交换友链，请先添加本站信息，再点击右侧按钮申请。</p>
            <button class="apply-btn" @click="modalOpen = true">
              <FaIcon name="plus" /> 申请友链
            </button>
          </div>
        </section>

        <!-- 友链卡片 -->
        <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <a
            v-for="(friend, index) in friendList"
            :key="friend.id"
            :href="friend.url"
            target="_blank"
            rel="noopener noreferrer"
            v-reveal="{ delay: (index % 3) * 80 }"
            class="friend-card"
            @mousemove="onTilt"
            @mouseleave="resetTilt"
          >
            <img :src="friend.avatar" :alt="friend.name" class="friend-card__avatar" />
            <div class="min-w-0 flex-1">
              <p class="friend-card__name">{{ friend.name }}</p>
              <p class="friend-card__desc">{{ friend.description }}</p>
            </div>
          </a>
        </div>
      </div>
    </div>

    <!-- 申请弹窗 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="modalOpen" class="fixed inset-0 z-[500] flex items-center justify-center bg-black/45 p-4" @click.self="modalOpen = false">
          <div class="max-h-[88vh] w-full max-w-lg overflow-y-auto border border-[var(--hud-line)] bg-[var(--hud-panel)] p-6  ">
            <h3 class="mb-4 flex items-center gap-2 text-lg font-bold text-[var(--hud-white)]">
              <FaIcon name="link" class="text-[var(--hud-red)]" /> 申请友链
            </h3>

            <div class="mb-4 bg-[var(--hud-panel-2)] p-4 text-xs leading-relaxed text-[var(--hud-sub)]">
              <p class="mb-1 font-semibold text-[var(--hud-text)]">友链须知</p>
              <ul class="list-inside list-disc space-y-1">
                <li>站点内容需健康向上，无违法违规内容</li>
                <li>站点需能正常访问，且有一定原创内容</li>
                <li>请先添加本站链接，再进行申请</li>
                <li>本站保留最终解释权</li>
              </ul>
            </div>

            <div class="flex flex-col gap-3">
              <input v-model="form.name" class="friend-input" placeholder="站点名称 *" />
              <input v-model="form.url" class="friend-input" placeholder="站点地址 *（https://）" />
              <input v-model="form.avatar" class="friend-input" placeholder="头像地址" />
              <input v-model="form.description" class="friend-input" placeholder="站点描述" />
              <input v-model="form.email" class="friend-input" placeholder="联系邮箱" />
            </div>

            <div class="mt-5 flex justify-end gap-3">
              <button class="border border-[var(--hud-line)] px-5 py-2 text-sm text-[var(--hud-sub)] " @click="modalOpen = false">取消</button>
              <button class="bg-[var(--hud-red)] px-5 py-2 text-sm text-white" @click="submit">提交申请</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
.info-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 12px;
  border-radius: 0;
  background-color: rgb(230 57 70 / 5%);

  &__label {
    flex-shrink: 0;
    font-size: 12.5px;
    color: var(--hud-sub);
  }

  &__value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
    color: #4b5563;

    .dark & {
      color: #cbd5e1;
    }
  }

  &__copy {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 0;
    font-size: 12px;
    color: var(--hud-red);
    transition: all 0.2s;

    &:hover {
      background-color: rgb(230 57 70 / 14%);
    }

    &--done {
      color: #33a474;
    }
  }
}

.apply-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  border-radius: 0;
  font-size: 13px;
  color: #fff;
  background: var(--hud-red);
  transition: background-color 0.2s ease;

  &:hover {
    background: var(--hud-red);
    opacity: 0.85;
  }
}

.friend-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
  border-radius: 0;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  transition: border-color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
  }

  &__avatar {
    width: 52px;
    height: 52px;
    flex-shrink: 0;
    border-radius: 0;
    object-fit: cover;
  }

  &__name {
    font-size: 15px;
    font-weight: 700;
    color: var(--hud-white);

    display: -webkit-box;
    -webkit-line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;

    .dark & {
      color: #f1f3f5;
    }
  }

  &__desc {
    margin-top: 3px;
    font-size: 12.5px;
    color: var(--hud-sub);

    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
}

.friend-input {
  width: 100%;
  padding: 9px 12px;
  border-radius: 0;
  border: 1px solid var(--hud-line);
  font-size: 13.5px;
  outline: none;
  background-color: transparent;
  color: inherit;
  transition: border-color 0.2s;

  &:focus {
    border-color: var(--hud-red);
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.22s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
