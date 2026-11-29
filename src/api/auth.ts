import { request } from '@/utils/request';

export interface AdminUser {
  username: string;
  nickname: string;
  role: string;
  token: string;
}

export function login(username: string, password: string): Promise<AdminUser> {
  return request<AdminUser>('/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}
