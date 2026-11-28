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
