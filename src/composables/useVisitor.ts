import { computed, ref } from 'vue';
import {
  fetchVisitorRequest,
  registerVisitorRequest,
  type VisitorProfile,
} from '@/api/site';
import { clearVisitorToken, saveVisitorToken, visitorToken } from '@/utils/request';

/**
 * 前台访客身份（模块级单例）：与后台登录完全隔离。
 * 首页挂载时调用 ensure()：无有效 token 则弹出身份登记弹窗。
 */
const profile = ref<VisitorProfile | null>(null);
const ready = ref(false);
const gateOpen = ref(false);
const loading = ref(false);
const error = ref('');

function tokenValid(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    let base = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (base.length % 4) base += '=';
    const payload = JSON.parse(atob(base)) as { exp?: unknown; scope?: unknown };
    return (
      payload.scope === 'visitor' &&
      typeof payload.exp === 'number' &&
      payload.exp > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

function apply(profileData: VisitorProfile) {
  profile.value = profileData;
  if (profileData.token) saveVisitorToken(profileData.token);
}

/** 请求服务端访客档案；token 优先、IP 兜底，token 失效时由服务端回签 */
async function load(): Promise<boolean> {
  if (!tokenValid(visitorToken())) {
    clearVisitorToken();
    profile.value = null;
    return false;
  }
  loading.value = true;
  error.value = '';
  try {
    apply(await fetchVisitorRequest());
    return true;
  } catch (err) {
    error.value = err instanceof Error ? err.message : '访客身份加载失败';
    profile.value = null;
    return false;
  } finally {
    loading.value = false;
    ready.value = true;
  }
}

/** 首页调用：已有有效身份直接恢复，否则弹出登记弹窗 */
async function ensure() {
  const ok = await load();
  if (!ok) gateOpen.value = true;
}

/** 登记访客身份：昵称 + 头像库内头像 */
async function register(nickname: string, avatar: string): Promise<boolean> {
  loading.value = true;
  error.value = '';
  try {
    apply(await registerVisitorRequest(nickname.trim(), avatar));
    gateOpen.value = false;
    return true;
  } catch (err) {
    error.value = err instanceof Error ? err.message : '访客身份登记失败';
    return false;
  } finally {
    loading.value = false;
  }
}

function openGate() {
  gateOpen.value = true;
}

function closeGate() {
  // 未登记身份不允许关闭：否则访客无法提交互动
  if (profile.value) gateOpen.value = false;
}

export function useVisitor() {
  return {
    profile: computed(() => profile.value),
    ready: computed(() => ready.value),
    gateOpen: computed(() => gateOpen.value),
    loading: computed(() => loading.value),
    error: computed(() => error.value),
    ensure,
    load,
    register,
    openGate,
    closeGate,
  };
}
