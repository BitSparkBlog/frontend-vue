interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

/** 访客 token：与后台 token 分离存储，避免访客身份污染后台鉴权 */
const VISITOR_KEY = 'bitspark:visitor-auth';

export function visitorToken(): string {
  try {
    return localStorage.getItem(VISITOR_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveVisitorToken(token: string): void {
  try {
    if (token) localStorage.setItem(VISITOR_KEY, token);
  } catch {
    /* 隐私模式下忽略持久化失败，仍允许本次会话使用 */
  }
}

export function clearVisitorToken(): void {
  try {
    localStorage.removeItem(VISITOR_KEY);
  } catch {
    /* ignore */
  }
}

const BASE_URL = import.meta.env.VITE_API_BASE ?? '/api';

function storedToken(): string {
  try {
    const raw = localStorage.getItem('bitspark:admin-auth');
    if (!raw || raw === '1') return '';
    const parsed = JSON.parse(raw) as { token?: unknown };
    return typeof parsed.token === 'string' ? parsed.token : '';
  } catch {
    return '';
  }
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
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
