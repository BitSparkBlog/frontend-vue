/**
 * 全站统一身份槽：管理员与访客共用 localStorage 键 `bitspark:auth`，存结构化 JSON。
 * 靠 token payload 的 scope 区分身份：
 * - 管理员：后台签发，payload 无 scope（或 role=superadmin/admin/editor）
 * - 访客：scope=visitor，由 /visitor/register 签发
 * 这样管理员登录后台后打开首页，不会因为没有「访客 token」而被弹登记弹窗。
 */

export const AUTH_KEY = 'bitspark:auth';

/** 旧键：仅用于一次性迁移，迁移后不再写入 */
const LEGACY_ADMIN_KEY = 'bitspark:admin-auth';
const LEGACY_VISITOR_KEY = 'bitspark:visitor-auth';

export interface StoredAuth {
  username?: string;
  nickname: string;
  role: string;
  token: string;
  /** 访客专有 */
  avatar?: string;
  id?: string;
}

/** 解析 JWT payload，仅用于本地识别身份，不作签名校验 */
function payloadOf(token: string): { scope?: unknown; role?: unknown; exp?: unknown; sub?: unknown } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    let base = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (base.length % 4) base += '=';
    const payload = JSON.parse(atob(base)) as { scope?: unknown; role?: unknown; exp?: unknown; sub?: unknown };
    return payload && typeof payload === 'object' ? payload : null;
  } catch {
    return null;
  }
}

function tokenAlive(token: string): boolean {
  const payload = payloadOf(token);
  return !!payload && typeof payload.exp === 'number' && payload.exp > Math.floor(Date.now() / 1000);
}

/** 访客身份以 scope=visitor 为准，role 仅作兼容兜底 */
export function isVisitorAuth(auth: StoredAuth | null): boolean {
  if (!auth?.token) return false;
  const payload = payloadOf(auth.token);
  if (payload && 'scope' in payload) return payload.scope === 'visitor';
  return auth.role === 'visitor';
}

/** 把旧键的登录态一次性迁到统一槽：管理员结构化 JSON、访客旧纯 token */
function migrateLegacy(): void {
  try {
    if (localStorage.getItem(AUTH_KEY)) return;
    const legacyAdmin = localStorage.getItem(LEGACY_ADMIN_KEY);
    if (legacyAdmin && legacyAdmin !== '1') {
      localStorage.setItem(AUTH_KEY, legacyAdmin);
      localStorage.removeItem(LEGACY_ADMIN_KEY);
      return;
    }
    const legacyVisitor = localStorage.getItem(LEGACY_VISITOR_KEY);
    if (legacyVisitor) {
      localStorage.setItem(AUTH_KEY, JSON.stringify({ role: 'visitor', nickname: '', token: legacyVisitor }));
      localStorage.removeItem(LEGACY_VISITOR_KEY);
    }
  } catch {
    /* ignore */
  }
}

export function readAuth(): StoredAuth | null {
  migrateLegacy();
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw || raw === '1') return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuth>;
    if (typeof parsed.token !== 'string' || !parsed.token || !tokenAlive(parsed.token)) return null;
    return {
      username: typeof parsed.username === 'string' ? parsed.username : undefined,
      nickname: typeof parsed.nickname === 'string' ? parsed.nickname : '',
      role: typeof parsed.role === 'string' ? parsed.role : '',
      token: parsed.token,
      avatar: typeof parsed.avatar === 'string' ? parsed.avatar : undefined,
      id: typeof parsed.id === 'string' ? parsed.id : undefined,
    };
  } catch {
    return null;
  }
}

export function writeAuth(auth: StoredAuth): void {
  try {
    localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  } catch {
    /* 隐私模式下忽略持久化失败，仍允许本次会话使用 */
  }
}

export function clearAuth(): void {
  try {
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(LEGACY_ADMIN_KEY);
    localStorage.removeItem(LEGACY_VISITOR_KEY);
  } catch {
    /* ignore */
  }
}

/** 后台接口用的 token：访客身份不下发，避免访客 token 冒充后台鉴权 */
export function adminToken(): string {
  const auth = readAuth();
  if (!auth || isVisitorAuth(auth)) return '';
  return auth.token;
}

/** 访客接口用的 token：仅访客身份下发 */
export function visitorToken(): string {
  const auth = readAuth();
  if (!auth || !isVisitorAuth(auth)) return '';
  return auth.token;
}

/** 从当前身份槽读取账号 ID，供后台置灰自我保护按钮 */
export function authSubject(): string {
  const token = adminToken();
  if (!token) return '';
  const payload = payloadOf(token);
  return payload && typeof payload.sub === 'string' ? payload.sub : '';
}
