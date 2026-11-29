import { request } from '@/utils/request';
import type {
  Album,
  Article,
  BrandPartner,
  Cate,
  Comment,
  Echo,
  Equipment,
  Footprint,
  Milestone,
  Profile,
  RecordItem,
  Resume,
  Rss,
  SponsorRecord,
  SponsorTier,
  Statis,
  Tag,
  Wall,
  Web,
  WebConfig,
} from '@/types';
import type {
  AdminActivity,
  AdminAlbum,
  AdminArticle,
  AdminCategory,
  AdminComment,
  AdminLink,
  AdminMessage,
  AdminSettingGroup,
  AdminTag,
} from '@/data/admin';

export interface SwiperItem {
  id: string;
  title: string;
  image: string;
  url: string;
}

export interface AdminBootstrap {
  adminStats: { key: string; label: string; value: number; delta: string; unit: string; icon: string }[];
  trafficTrend: { month: string; views: number; visits: number }[];
  categoryDistribution: { name: string; value: number }[];
  adminArticles: AdminArticle[];
  adminCategories: AdminCategory[];
  adminTags: AdminTag[];
  adminComments: AdminComment[];
  adminMessages: AdminMessage[];
  adminAlbums: AdminAlbum[];
  adminLinks: AdminLink[];
  adminActivities: AdminActivity[];
  adminSettings: AdminSettingGroup[];
}

export interface SiteBootstrap {
  profile: Profile;
  webConfig: WebConfig;
  statis: Statis;
  siteStartDate: string;
  typedWords: string[];
  emojiBag: string[];
  swiper: SwiperItem[];
  theme: Record<string, unknown>;
  cateList: Cate[];
  tagList: Tag[];
  articleList: Article[];
  commentList: Comment[];
  wallList: Wall[];
  echoList: Echo[];
  recordList: RecordItem[];
  friendList: Web[];
  sponsorTiers: SponsorTier[];
  sponsorRecords: SponsorRecord[];
  brandPartners: BrandPartner[];
  footprintList: Footprint[];
  milestoneList: Milestone[];
  equipmentList: Equipment[];
  rssList: Rss[];
  albumList: Album[];
  resumeData: Resume;
  about: Record<string, unknown>;
  admin: AdminBootstrap;
}

/** 前台 section：base/shell 全站启动加载，其余由各页面单独请求 */
export type SiteSection =
  | 'base' | 'shell' | 'home' | 'article' | 'cate' | 'tags' | 'tag' | 'data'
  | 'album' | 'wall' | 'record' | 'friend' | 'sponsor' | 'footprint'
  | 'milestone' | 'fishpond' | 'echoes' | 'equipment' | 'resume' | 'my';

/** 后台 section：与 superadmin 各管理页面一一对应 */
export type AdminSection =
  | 'dashboard' | 'articles' | 'categories' | 'tags' | 'comments' | 'messages'
  | 'albums' | 'links' | 'settings' | 'slides' | 'resume' | 'profile'
  | 'records' | 'wall' | 'fishpond' | 'echoes' | 'footprints' | 'milestones'
  | 'equipments' | 'sponsors';

/** section 返回片段：admin 后台接口统一包在 admin 键下 */
export type SectionPayload = Partial<SiteBootstrap> & { admin?: Partial<AdminBootstrap> };

export function fetchSiteSection(section: SiteSection): Promise<SectionPayload> {
  return request<SectionPayload>(`/site/${section}`);
}

export function fetchAdminSection(section: AdminSection): Promise<SectionPayload> {
  return request<SectionPayload>(`/admin/${section}`);
}

export function saveProfileRequest(profile: Profile): Promise<Profile> {
  return request<Profile>('/config/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  });
}

export interface SocialLinkPayload {
  name: string;
  url: string;
  icon: string;
  /** link = 图标 + 链接（缺省兼容旧配置）；image = 上传图片代替图标 */
  type?: 'link' | 'image';
  /** type=image 时展示的图片地址 */
  image?: string;
}

export interface TechItemPayload {
  name: string;
  icon: string;
}

export interface SiteConfig {
  title: string;
  subtitle: string;
  siteUrl: string;
  seoDescription: string;
  keywords: string;
  /** 建站时间，YYYY-MM-DDTHH:mm，写入 bs_config.site_start_date */
  siteStartDate: string;
  /** 工信部 ICP 备案号，写入 beian[0].label */
  icp: string;
  /** 公安网备案号，写入 beian[1].label */
  police: string;
  /** 页脚版权信息，写入 web_config.footer */
  copyright: string;
  /** 页脚 GitHub 链接，写入 social[GitHub].url */
  github: string;
  /** 页脚技术支持，写入 web_config.powered */
  powered: string;
  /** 侧栏作者社交列表，完整替换 web_config.social */
  social: SocialLinkPayload[];
  /** 侧栏技术栈列表，写入 about_section.technology */
  technologyList: TechItemPayload[];
}

export interface SiteSaveResult extends SiteConfig {
  /** 保存后的完整站点配置，供单一数据源同步 */
  webConfig: WebConfig;
}

export function saveSiteRequest(payload: SiteConfig): Promise<SiteSaveResult> {
  return request<SiteSaveResult>('/config/site', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export interface SettingsSaveResult {
  groups: AdminSettingGroup[];
  webConfig: WebConfig;
}

export function saveSettingsRequest(groups: AdminSettingGroup[]): Promise<SettingsSaveResult> {
  return request<SettingsSaveResult>('/config/settings', {
    method: 'PUT',
    body: JSON.stringify({ groups }),
  });
}

export interface CategoryPayload {
  name: string;
  slug: string;
  desc: string;
  status: 'active' | 'hidden';
}

export function createCategoryRequest(payload: CategoryPayload): Promise<AdminCategory> {
  return request<AdminCategory>('/cate', { method: 'POST', body: JSON.stringify(payload) });
}

export function updateCategoryRequest(id: string, payload: CategoryPayload): Promise<AdminCategory> {
  return request<AdminCategory>(`/cate/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

export function deleteCategoryRequest(id: string): Promise<{ id: string }> {
  return request<{ id: string }>(`/cate/${id}`, { method: 'DELETE' });
}

export interface UploadResult {
  url: string;
}

export function uploadAvatarRequest(file: File): Promise<UploadResult> {
  const body = new FormData();
  body.append('file', file);
  return request<UploadResult>('/upload/avatar', { method: 'POST', body });
}

/** 品牌图片字段 → 上传类型 */
export type BrandField = 'logo' | 'logoDark' | 'favicon';
export interface BrandConfig {
  logo: string;
  logoDark: string;
  favicon: string;
}

export function uploadBrandRequest(field: BrandField, file: File): Promise<UploadResult> {
  const body = new FormData();
  body.append('file', file);
  const type = field === 'logoDark' ? 'logo-dark' : field;
  return request<UploadResult>(`/upload/${type}`, { method: 'POST', body });
}

/** 通用后台图片上传：type 必须是后端白名单中的类型 */
export function uploadImageRequest(type: string, file: File): Promise<UploadResult> {
  const body = new FormData();
  body.append('file', file);
  return request<UploadResult>(`/upload/${type}`, { method: 'POST', body });
}

export function saveBrandRequest(payload: BrandConfig): Promise<BrandConfig> {
  return request<BrandConfig>('/config/brand', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export type AiWriteMode = 'outline' | 'article' | 'continue' | 'polish';

/** AI 编写：密钥留在服务端，前端只传写作要求与上下文 */
export function aiWriteRequest(payload: {
  mode: AiWriteMode;
  prompt: string;
  title?: string;
  content?: string;
}): Promise<{ content: string }> {
  return request('/ai/write', { method: 'POST', body: JSON.stringify(payload) });
}
