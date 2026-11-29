interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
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

export type { ApiResponse };
