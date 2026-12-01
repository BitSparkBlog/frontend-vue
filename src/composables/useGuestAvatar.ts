import { computed, onMounted, ref } from 'vue';
import { fetchGuestAvatarsRequest, selectGuestAvatarRequest } from '@/api/site';

/**
 * 访客随机头像：服务端按 IP 绑定，同一访客稳定用同一张；换一个会更新服务端绑定。
 * 头像库为空时 current 为空串，调用方自行回退原有头像规则。
 */
export function useGuestAvatar() {
  const list = ref<string[]>([]);
  const current = ref('');
  const ready = ref(false);
  const switching = ref(false);

  async function load() {
    try {
      const result = await fetchGuestAvatarsRequest();
      list.value = result.list.map((item) => item.url).filter(Boolean);
      current.value = result.avatar || result.random || list.value[0] || '';
    } catch {
      list.value = [];
      current.value = '';
    } finally {
      ready.value = true;
    }
  }

  onMounted(load);

  /** 换一个：请服务端在库内另选一张并写入 IP 绑定，预览与后续提交保持一致 */
  async function shuffle() {
    if (list.value.length < 2 || switching.value) return;
    const next = list.value.filter((url) => url !== current.value);
    if (!next.length) return;
    const url = next[Math.floor(Math.random() * next.length)] ?? list.value[0];
    switching.value = true;
    try {
      const result = await selectGuestAvatarRequest(url);
      current.value = result.avatar || url;
    } catch {
      // 换头像失败时保留当前绑定，不影响提交
    } finally {
      switching.value = false;
    }
  }

  /** 提交时取当前绑定头像；服务端已按 IP 绑定，不再二次随机 */
  function take() {
    return current.value;
  }

  return {
    avatar: computed(() => current.value),
    ready: computed(() => ready.value),
    canShuffle: computed(() => list.value.length > 1),
    shuffle,
    take,
  };
}
