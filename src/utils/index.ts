/**
 * 通用工具集（对齐源站 src/utils）
 */

/** 根据种子生成稳定的 Picsum 图片地址 */
export function getCover(seed: string | number, w = 800, h = 500): string {
  return `https://picsum.photos/seed/${encodeURIComponent(String(seed))}/${w}/${h}`;
}

/** 稳定取图（同一 seed 恒定返回同一张） */
export function getStableImage(seed: string | number, w = 800, h = 500): string {
  return getCover(seed, w, h);
}

/** 随机取图 */
export function getRandomImage(w = 800, h = 500): string {
  return `https://picsum.photos/${w}/${h}?random=${Math.floor(Math.random() * 100000)}`;
}

/** 指定范围随机整数 */
export function getRandom(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** 从数组随机取一项 */
export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** 随机取若干项（不重复） */
export function pickMany<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  const result: T[] = [];
  while (result.length < count && copy.length) {
    result.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  }
  return result;
}

/** 生成稳定 hash */
export function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/** 防抖 */
export function debounce<T extends (...args: never[]) => void>(fn: T, delay = 200) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/** 节流 */
export function throttle<T extends (...args: never[]) => void>(fn: T, wait = 200) {
  let last = 0;
  return (...args: Parameters<T>) => {
    const now = Date.now();
    if (now - last >= wait) {
      last = now;
      fn(...args);
    }
  };
}

/** 判断是否为本地图片 */
export function isLocalImage(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('/') || url.startsWith('data:') || url.startsWith('blob:');
}

/** URL 安全解码 */
export function safeDecode(str: string): string {
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

/** 复制文本到剪贴板 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }
}

/** 滚动到指定位置 */
export function scrollToTop(smooth = true) {
  window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
}

/** 段落数 → 阅读时长（分钟） */
export function readingTime(content = ''): number {
  const words = content.replace(/\s+/g, '').length;
  return Math.max(1, Math.round(words / 400));
}

/**
 * 生成 UUID v4。
 * crypto.randomUUID() 只在安全上下文（HTTPS / localhost）可用，
 * 用局域网 HTTP 访问 dev server 时会缺失，因此统一走 getRandomValues，
 * 极旧环境再用 Math.random 兜底。
 */
export function createUuid(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'));
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10).join(''),
  ].join('-');
}

const VISITOR_ID_KEY = 'bitspark:visitor-id';
let cachedVisitorId = '';

/** 获取稳定的访客标识：用于文章点赞去重，不依赖登录 */
export function getVisitorId(): string {
  if (cachedVisitorId) return cachedVisitorId;
  if (typeof window === 'undefined') return '';
  try {
    let id = window.localStorage.getItem(VISITOR_ID_KEY) ?? '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      id = createUuid();
      window.localStorage.setItem(VISITOR_ID_KEY, id);
    }
    cachedVisitorId = id;
  } catch {
    cachedVisitorId = createUuid();
  }
  return cachedVisitorId;
}
