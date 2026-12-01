import { readonly, ref } from 'vue';
import { fetchMe, login as loginRequest, type AdminUser } from '@/api/auth';
import { adminToken, clearAuth, isVisitorAuth, readAuth, writeAuth } from '@/utils/auth';

/** 管理员登录态从统一身份槽读取；访客身份不算管理员登录 */
function storedAdmin(): AdminUser | null {
  const auth = readAuth();
  if (!auth || isVisitorAuth(auth) || !auth.username) return null;
  return {
    username: auth.username,
    nickname: auth.nickname,
    role: auth.role,
    avatar: auth.avatar,
    token: auth.token,
  };
}

const loggedIn = ref<boolean>(Boolean(adminToken()));
const currentUser = ref<AdminUser | null>(storedAdmin());

export function useAdminAuth() {
  async function login(username: string, password: string, captchaId: string, captcha: string): Promise<boolean> {
    try {
      const user = await loginRequest(username.trim(), password, captchaId, captcha);
      loggedIn.value = true;
      currentUser.value = user;
      writeAuth(user);
      return true;
    } catch {
      return false;
    }
  }

  /** 已有登录态下从 /me 补齐个人资料头像，无需重新登录；取数失败保留本地原值 */
  async function syncAvatar(): Promise<void> {
    const auth = readAuth();
    if (!auth || isVisitorAuth(auth)) return;
    try {
      const me = await fetchMe();
      const avatar = me.avatar || undefined;
      if (currentUser.value?.avatar === avatar) return;
      if (currentUser.value) {
        currentUser.value = { ...currentUser.value, avatar };
      }
      writeAuth({ ...auth, avatar });
    } catch {
      /* 头像同步失败不影响登录态 */
    }
  }

  function logout() {
    loggedIn.value = false;
    currentUser.value = null;
    clearAuth();
  }

  return { loggedIn: readonly(loggedIn), currentUser: readonly(currentUser), login, logout, syncAvatar };
}
