import { readonly, ref } from 'vue';

/**
 * superadmin 登录态（纯前端 mock，不接接口）
 * 只要账号 >= 3 位、密码 >= 6 位即视为校验通过，状态写入 localStorage 以支持刷新保持。
 */
const STORAGE_KEY = 'bitspark:admin-auth';

function read(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

const loggedIn = ref<boolean>(read());

export function useAdminAuth() {
  /** mock 校验：账号至少 3 位、密码至少 6 位 */
  function login(username: string, password: string): boolean {
    const ok = username.trim().length >= 3 && password.length >= 6;
    if (ok) {
      loggedIn.value = true;
      try {
        localStorage.setItem(STORAGE_KEY, '1');
      } catch {
        /* 隐私模式下忽略持久化失败，仍允许本次会话登录 */
      }
    }
    return ok;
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
