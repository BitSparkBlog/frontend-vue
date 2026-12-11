import { adminToken, clearAuth } from '@/utils/auth';
import { usePageLoader } from '@/composables/usePageLoader';

interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

const BASE_URL = import.meta.env.VITE_API_BASE ?? '/api';

/** 后台请求 token：从统一身份槽读取，访客身份不会下发 */
function storedToken(): string {
  return adminToken();
}

// 兼容既有调用方：访客 token 同样来自统一身份槽
export { visitorToken } from '@/utils/auth';

/** 后台接口返回 401：身份失效，清掉统一槽并整页跳登录，带上当前地址便于登录后返回 */
function redirectToLogin(): void {
  clearAuth();
  if (typeof window === 'undefined') return;
  const from = window.location.pathname + window.location.search;
  window.location.replace(`/superadmin/login?redirect=${encodeURIComponent(from)}`);
}

/** 需要跳登录的 401：排除登录接口自身的业务错误（验证码/口令错误） */
function isAuthFailure(status: number, path: string): boolean {
  return status === 401 && path !== '/login';
}

/**
 * 对外请求入口：页面加载事务期间自动登记，供加载页等待全部请求返回。
 * 写操作（POST/PUT/DELETE）不登记，避免保存类请求拖住加载页。
 */
export function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase();
  const promise = requestRaw<T>(path, init);
  return method === 'GET' ? usePageLoader().track(promise) : promise;
}

async function requestRaw<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = storedToken();
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: {
        // FormData 必须由浏览器自动设置带 boundary 的 Content-Type
        ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new Error('无法连接数据接口');
  }

  if (!response.ok) {
    let message = `接口请求失败（${response.status}）`;
    try {
      const body = (await response.json()) as Partial<ApiResponse<unknown>>;
      if (body.message) message = body.message;
    } catch {
      // 上游返回非 JSON 时保留状态码提示
    }
    if (isAuthFailure(response.status, path)) redirectToLogin();
    throw new Error(message);
  }

  const payload = (await response.json()) as ApiResponse<T>;
  if (payload.code !== 0) {
    throw new Error(payload.message || '接口返回异常');
  }
  return payload.data;
}

/**
 * SSE 流式请求：逐帧解析 event/data，交给调用方处理。
 * 与 request() 共用 BASE_URL 与 JWT；不支持流式读取的浏览器直接报错。
 */
export async function streamRequest(
  path: string,
  init: RequestInit,
  onEvent: (event: string, data: unknown) => void,
  signal?: AbortSignal
): Promise<void> {
  const token = storedToken();
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      signal,
      headers: {
        ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch (error) {
    if (signal?.aborted) throw new Error('已停止生成');
    throw error instanceof Error && error.name === 'AbortError' ? new Error('已停止生成') : new Error('无法连接数据接口');
  }

  if (!response.ok) {
    let message = `接口请求失败（${response.status}）`;
    try {
      const body = (await response.json()) as Partial<ApiResponse<unknown>>;
      if (body.message) message = body.message;
    } catch {
      // 非 JSON 错误时保留状态码提示
    }
    if (isAuthFailure(response.status, path)) redirectToLogin();
    throw new Error(message);
  }
  if (!response.body) {
    throw new Error('当前浏览器不支持流式读取');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    let chunk: ReadableStreamReadResult<Uint8Array>;
    try {
      chunk = await reader.read();
    } catch (error) {
      if (error instanceof Error && (error.name === 'AbortError' || signal?.aborted)) {
        throw new Error('已停止生成');
      }
      throw error;
    }
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true }).replace(/\r\n/g, '\n');
    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const frame = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      let eventName = 'message';
      const dataLines: string[] = [];
      for (const line of frame.split('\n')) {
        if (line.startsWith('event:')) eventName = line.slice(6).trim();
        else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
      }
      if (dataLines.length > 0) {
        let data: unknown;
        try {
          data = JSON.parse(dataLines.join('\n'));
        } catch {
          continue;
        }
        onEvent(eventName, data);
      }
      boundary = buffer.indexOf('\n\n');
    }
  }
}

export type { ApiResponse };
