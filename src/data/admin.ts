import { siteData } from '@/stores/siteState';

export type PublishStatus = 'published' | 'draft' | 'review' | 'no_home';
export type AuditStatus = 'approved' | 'pending' | 'spam';
export type ResourceMode = 'free' | 'paid';

export interface ArticleResource {
  /** file=上传文件，link=外部链接；旧数据缺省按 file 处理 */
  kind?: 'file' | 'link';
  mode: ResourceMode;
  key: string;
  name: string;
  size: number;
  /** 付费金额，单位：分 */
  amountCent: number;
  /** 链接型资源的真实地址（仅广告/免费下发；付费由解锁接口返回） */
  link?: string;
  url: string;
}

export interface AdminArticle {
  id: string;
  title: string;
  content: string;
  cover?: string;
  /** 页面级 SEO 描述；留空时前台回退到文章摘要 */
  seoDescription?: string;
  keywords?: string;
  resource?: ArticleResource | null;
  category: string;
  tags: string[];
  author: string;
  status: PublishStatus;
  views: number;
  likes: number;
  comments: number;
  date: string;
  top: boolean;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  icon: string;
  desc: string;
  bgLight: string;
  bgDark: string;
  count: number;
  status: 'active' | 'hidden';
  showOnHome: boolean;
}

export interface AdminTag {
  id: string;
  name: string;
  slug: string;
  count: number;
  heat: number;
}

/** 后台支付订单 */
export interface AdminPaymentOrder {
  id: string;
  orderNo: string;
  articleId: string;
  articleTitle: string;
  resourceKey: string;
  visitorId: string;
  visitor: string;
  amountCent: number;
  channel: 'wechat' | 'alipay';
  status: 'pending' | 'paid' | 'closed';
  tradeNo: string;
  paidTime: string;
  createTime: string;
}

export interface AdminComment {
  id: string;
  author: string;
  article: string;
  content: string;
  date: string;
  status: AuditStatus;
  ip: string;
}

export interface AdminMessage {
  id: string;
  name: string;
  content: string;
  date: string;
  status: AuditStatus;
}

export interface AdminAlbum {
  id: string;
  name: string;
  desc: string;
  cover: string;
  photos: number;
  date: string;
  status: 'active' | 'hidden';
}

export interface AdminLink {
  id: string;
  name: string;
  url: string;
  desc: string;
  status: AuditStatus;
  date: string;
}

export interface AdminActivity {
  id: string;
  type: 'article' | 'comment' | 'message' | 'link' | 'system';
  action: string;
  target: string;
  time: string;
}

export interface AdminVisitor {
  id: string;
  username: string;
  nickname: string;
  avatar: string;
  /** 截断后的 IP 哈希，仅用于同 IP 访客识别 */
  ipHash: string;
  longitude: number | null;
  latitude: number | null;
  createTime: string;
  updateTime: string;
}

export interface AdminSettingGroup {
  key: string;
  label: string;
  en: string;
  items: {
    key: string;
    label: string;
    type: 'text' | 'textarea' | 'switch' | 'number' | 'select' | 'color' | 'image';
    value: string | boolean | number;
    hint?: string;
    min?: number;
    max?: number;
    options?: { label: string; value: string }[];
    /** 同组其他字段满足条件时才显示，用于水印类型切换 */
    visibleWhen?: { key: string; value: string | boolean | number };
  }[];
}

export const adminStats = siteData.admin.adminStats;
export const trafficTrend = siteData.admin.trafficTrend;
export const categoryDistribution = siteData.admin.categoryDistribution;
export const adminArticles = siteData.admin.adminArticles as AdminArticle[];
export const adminCategories = siteData.admin.adminCategories as AdminCategory[];
export const adminTags = siteData.admin.adminTags as AdminTag[];
export const adminComments = siteData.admin.adminComments as AdminComment[];
export const adminMessages = siteData.admin.adminMessages as AdminMessage[];
export const adminAlbums = siteData.admin.adminAlbums as AdminAlbum[];
export const adminLinks = siteData.admin.adminLinks as AdminLink[];
export const adminActivities = siteData.admin.adminActivities as AdminActivity[];
export const adminVisitors = siteData.admin.adminVisitors as AdminVisitor[];
export const adminPaymentOrders = siteData.admin.adminPaymentOrders as AdminPaymentOrder[];
export const adminSettings = siteData.admin.adminSettings as AdminSettingGroup[];
