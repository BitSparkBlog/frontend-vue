import { computed, ref } from 'vue';
import {
  fetchVisitorRequest,
  registerVisitorRequest,
  type VisitorProfile,
} from '@/api/site';
import { clearAuth, isVisitorAuth, readAuth, visitorToken, writeAuth } from '@/utils/auth';

/**
 * 前台访客身份（模块级单例）：与后台共用 bitspark:auth 统一身份槽。
 * 进入首页调用 ensure()：管理员身份直接跳过，无访客身份才弹登记弹窗。
 */
const profile = ref<VisitorProfile | null>(null);
const ready = ref(false);
const gateOpen = ref(false);
const loading = ref(false);
const error = ref('');

function apply(profileData: VisitorProfile) {
  profile.value = profileData;
  // 访客身份结构化写入统一槽，role 明确标记，避免与管理员混淆
  writeAuth({
    role: 'visitor',
    nickname: profileData.nickname,
    avatar: profileData.avatar,
    token: profileData.token,
    id: profileData.id,
  });
}

/** 请求服务端访客档案；管理员身份跳过，token 缺失/失效时由调用方决定弹窗 */
async function load(): Promise<boolean> {
  // 管理员登录态：不属于访客体系，直接跳过，绝不清除管理员身份
  const auth = readAuth();
  if (auth && !isVisitorAuth(auth)) {
    profile.value = null;
    ready.value = true;
    return true;
  }
  if (!visitorToken()) {
    clearAuth();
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

/** 首页调用：管理员跳过登记；已有有效访客身份直接恢复，否则弹出登记弹窗 */
async function ensure() {
  const ok = await load();
  if (!ok) gateOpen.value = true;
}

/** 登记访客身份：昵称 + 头像库内头像；会覆盖统一槽内的旧身份 */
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
