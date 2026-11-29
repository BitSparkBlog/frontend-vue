import { request } from '@/utils/request';

export interface AdminUser {
  username: string;
  nickname: string;
  role: string;
  token: string;
}

export interface Captcha {
  id: string;
  image: string;
}

export function fetchCaptcha(): Promise<Captcha> {
  return request<Captcha>('/captcha');
}

export function login(username: string, password: string, captchaId: string, captcha: string): Promise<AdminUser> {
  return request<AdminUser>('/login', {
    method: 'POST',
    body: JSON.stringify({ username, password, captchaId, captcha }),
  });
}
