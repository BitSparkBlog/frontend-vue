import { readonly, ref } from 'vue';

/** 后台操作反馈：全局单例，避免每个管理页各写一套提示 */
const message = ref('');
const visible = ref(false);
let timer: number | undefined;

export function useAdminToast() {
  function show(text: string) {
    message.value = text;
    visible.value = true;
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      visible.value = false;
    }, 2400);
  }

  return { message: readonly(message), visible: readonly(visible), show };
}
