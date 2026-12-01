import { request } from '@/utils/request';

export interface AdminUser {
  username: string;
  nickname: string;
  role: string;
  /** 后台身份头像：后端取自个人资料设置 */
  avatar?: string;
  token: string;
}

export interface AdminMe {
  id: string;
  username: string;
  role: string;
  avatar: string;
  exp: number;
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

/** 当前登录账号信息：用于在已有登录态下补齐个人资料头像 */
export function fetchMe(): Promise<AdminMe> {
  return request<AdminMe>('/me');
}
