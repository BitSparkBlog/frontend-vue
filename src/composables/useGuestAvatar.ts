import { computed, onMounted, ref } from 'vue';
import { fetchGuestAvatarsRequest } from '@/api/site';

/**
 * 访客随机头像：从后台头像库取一张，可手动换一张。
 * 头像库为空时 current 为空串，调用方自行回退原有头像规则。
 */
export function useGuestAvatar() {
  const list = ref<string[]>([]);
  const current = ref('');
  const ready = ref(false);

  async function load() {
    try {
      const result = await fetchGuestAvatarsRequest();
      list.value = result.list.map((item) => item.url).filter(Boolean);
      current.value = result.random || list.value[0] || '';
    } catch {
      list.value = [];
      current.value = '';
    } finally {
      ready.value = true;
    }
  }

  onMounted(load);

  function shuffle() {
    if (list.value.length < 2) return;
    const next = list.value.filter((url) => url !== current.value);
    current.value = next[Math.floor(Math.random() * next.length)] ?? list.value[0];
  }

  /** 提交时取当前头像；库内有多张则顺带换一张，供下次提交使用 */
  function take() {
    if (list.value.length > 1) shuffle();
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
