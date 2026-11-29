import { readonly, ref } from 'vue';
import { login as loginRequest } from '@/api/auth';

const STORAGE_KEY = 'bitspark:admin-auth';

function read(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    if (raw === '1') return true;
    return Boolean(JSON.parse(raw).token);
  } catch {
    return false;
  }
}

const loggedIn = ref<boolean>(read());

export function useAdminAuth() {
  async function login(username: string, password: string, captchaId: string, captcha: string): Promise<boolean> {
    try {
      const user = await loginRequest(username.trim(), password, captchaId, captcha);
      loggedIn.value = true;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      } catch {
        /* 隐私模式下忽略持久化失败，仍允许本次会话登录 */
      }
      return true;
    } catch {
      return false;
    }
  }

  function logout() {
    loggedIn.value = false;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  return { loggedIn: readonly(loggedIn), login, logout };
}
