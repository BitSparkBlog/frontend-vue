import { readonly, ref } from 'vue';
import { login as loginRequest, type AdminUser } from '@/api/auth';

const STORAGE_KEY = 'bitspark:admin-auth';

function tokenFrom(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as { token?: unknown };
    return typeof parsed.token === 'string' ? parsed.token : '';
  } catch {
    return '';
  }
}

function tokenValid(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    let base = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (base.length % 4) base += '=';
    const payload = JSON.parse(atob(base)) as { exp?: unknown };
    return typeof payload.exp === 'number' && payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function read(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const token = tokenFrom(raw);
    if (!tokenValid(token)) {
      localStorage.removeItem(STORAGE_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

const loggedIn = ref<boolean>(read());

function userFrom(raw: string): AdminUser | null {
  try {
    if (!raw || raw === '1') return null;
    const parsed = JSON.parse(raw) as Partial<AdminUser>;
    if (typeof parsed.username !== 'string' || typeof parsed.token !== 'string') return null;
    return {
      username: parsed.username,
      nickname: typeof parsed.nickname === 'string' ? parsed.nickname : '',
      role: typeof parsed.role === 'string' ? parsed.role : '',
      token: parsed.token,
    };
  } catch {
    return null;
  }
}

function storedUser(): AdminUser | null {
  try {
    return userFrom(localStorage.getItem(STORAGE_KEY) ?? '');
  } catch {
    return null;
  }
}

const currentUser = ref<AdminUser | null>(storedUser());

export function useAdminAuth() {
  async function login(username: string, password: string, captchaId: string, captcha: string): Promise<boolean> {
    try {
      const user = await loginRequest(username.trim(), password, captchaId, captcha);
      loggedIn.value = true;
      currentUser.value = user;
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
    currentUser.value = null;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  return { loggedIn: readonly(loggedIn), currentUser: readonly(currentUser), login, logout };
}
