import { request, streamRequest, visitorToken } from '@/utils/request';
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
  PaymentOrderResult,
  PaymentOrderStatus,
  PaymentChannel,
  PaymentChannels,
} from '@/types';
import type {
  AdminActivity,
  AdminAlbum,
  AdminArticle,
  AdminCategory,
  AdminComment,
  AdminLink,
  AdminMessage,
  AdminPaymentOrder,
  AdminSettingGroup,
  AdminTag,
  AdminVisitor,
  PublishStatus,
} from '@/data/admin';

export interface SwiperItem {
  id: string;
  title: string;
  /** 电脑端图片 */
  image: string;
  /** 移动端图片，未配置时回退到 image */
  imageMobile?: string;
  url: string;
}

export interface AdminBootstrap {
  adminStats: { key: string; label: string; value: number; delta: string; unit: string; icon: string }[];
  trafficTrend: { month: string; views: number; visits: number }[];
  trafficDaily: { date: string; views: number; visits: number }[];
  categoryDistribution: { name: string; value: number }[];
  adminArticles: AdminArticle[];
  adminCategories: AdminCategory[];
  adminTags: AdminTag[];
  adminComments: AdminComment[];
  adminMessages: AdminMessage[];
  adminAlbums: AdminAlbum[];
  adminLinks: AdminLink[];
  adminVisitors: AdminVisitor[];
  adminPaymentOrders: AdminPaymentOrder[];
  adminActivities: AdminActivity[];
  adminSettings: AdminSettingGroup[];
  /** AI 编写配置（脱敏）：密钥只返回是否已配置，不返回明文 */
  adminAiSettings: AiSettings;
  /** 高德配置：Web 服务密钥脱敏，JSAPI Key / 安全密钥按管理端需要回显 */
  amapSettings: AmapSettings;
  /** 支付配置：按管理端要求回显已配置值（含密钥明文，仅可信网络下使用） */
  paymentSettings: PaymentSettingsView;
}

/** 访客地图坐标：城市级聚合，仅坐标与人数，不含个人隐私 */
export interface VisitorGeoPoint {
  longitude: number;
  latitude: number;
  visitors: number;
}

/** 高德配置：Web 服务密钥脱敏，JSAPI Key / 安全密钥需浏览器明文加载 */
export interface AmapSettings {
  configured: boolean;
  updatedAt: string;
  /** 浏览器端 JSAPI Key，需在高德开放平台配置域名白名单 */
  jsapiKey: string;
  /** JSAPI 2.0 安全密钥，与 Key 配套使用 */
  securityJsCode: string;
}

export interface AmapSettingsPayload {
  key: string;
  clearKey?: boolean;
  jsapiKey?: string;
  securityJsCode?: string;
}

export type AiProtocol = 'openai' | 'openai-response' | 'anthropic';

export interface AiSettings {
  configured: boolean;
  /** 接口地址前缀，填到含版本号为止 */
  baseUrl: string;
  model: string;
  protocol: AiProtocol;
}

export interface BaiduSitemapSettings {
  /** 每个子 sitemap 的链接数，1 ~ 50000 */
  perPage: number;
  includeCate: boolean;
  includeTag: boolean;
  includePages: boolean;
  generatedAt: string;
  url: string;
  count: number;
  size: number;
}

export type BaiduSitemapPayload = Pick<
  BaiduSitemapSettings,
  'perPage' | 'includeCate' | 'includeTag' | 'includePages'
>;

export interface BaiduSettings {
  configured: boolean;
  /** 站点地址，来自系统设置；推送 URL 由它拼接 */
  siteUrl: string;
  updatedAt: string;
  sitemap: BaiduSitemapSettings;
}

export interface IndexNowSettings {
  configured: boolean;
  siteUrl: string;
  /** 站点根目录验证文件地址，用于提交前自查 */
  keyFileUrl: string;
  endpoint: string;
  updatedAt: string;
}

export interface IndexNowPushItem {
  url: string;
  status: 'success' | 'failed';
  message: string;
}

export interface IndexNowPushResult {
  total: number;
  success: number;
  failed: number;
  /** IndexNow HTTP 状态码：200 已处理 / 202 已接收待验证密钥 */
  status: number;
  results: IndexNowPushItem[];
}

export interface BaiduArticle {
  id: string;
  title: string;
  url: string;
  date: string;
  status: string;
  pushed: boolean;
  pushedAt: string;
}

export interface BaiduPushResultItem {
  id: string;
  title?: string;
  status: 'success' | 'failed' | 'skipped';
  message: string;
  pushedAt?: string;
}

export interface BaiduPushResult {
  total: number;
  success: number;
  failed: number;
  skipped: number;
  remain: number | null;
  results: BaiduPushResultItem[];
  articles: BaiduArticle[];
}

export interface AiSettingsPayload {
  /** 留空表示保持原密钥不变 */
  apiKey: string;
  baseUrl: string;
  model: string;
  protocol: AiProtocol;
  /** true = 删除已保存密钥（优先于 apiKey） */
  clearApiKey: boolean;
}

export interface ArticlePagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ArticleListQuery {
  page?: number;
  pageSize?: number;
  cateId?: string;
  tagId?: string;
  keyword?: string;
  /** true = 排除 status=no_home 的文章 */
  home?: boolean;
  excludeId?: string;
}

export interface ArticleListResult {
  articleList: Article[];
  articlePagination: ArticlePagination;
}

export interface ArticleArchiveGroup {
  year: number;
  month: number;
  label: string;
  words: number;
  articles: Pick<Article, 'id' | 'title' | 'createTime'>[];
}

export interface ArticleCalendarItem {
  date: string;
  count: number;
}

export interface SiteBootstrap {
  profile: Profile;
  webConfig: WebConfig;
  baiduSettings: BaiduSettings;
  baiduArticles: BaiduArticle[];
  indexnowSettings: IndexNowSettings;
  indexnowArticles: BaiduArticle[];
  statis: Statis;
  siteStartDate: string;
  typedWords: string[];
  emojiBag: string[];
  swiper: SwiperItem[];
  theme: Record<string, unknown>;
  cateList: Cate[];
  tagList: Tag[];
  /** 兼容旧版聚合 section；新页面均改用独立分页/详情接口 */
  articleList: Article[];
  articleDetail: Article | null;
  articlePrev: Article | null;
  articleNext: Article | null;
  articleHotList: Article[];
  articleArchive: ArticleArchiveGroup[];
  articleCalendar: ArticleCalendarItem[];
  commentList: Comment[];
  wallList: Wall[];
  visitorGeoList: VisitorGeoPoint[];
  echoList: Echo[];
  recordList: RecordItem[];
  friendList: Web[];
  sponsorTiers: SponsorTier[];
  sponsorRecords: SponsorRecord[];
  brandPartners: BrandPartner[];
  /** 已开启且可用的支付通道，供收银台只展示可支付方式 */
  paymentChannels: PaymentChannels;
  footprintList: Footprint[];
  milestoneList: Milestone[];
  equipmentList: Equipment[];
  rssList: Rss[];
  albumList: Album[];
  resumeData: Resume;
  about: Record<string, unknown>;
  admin: AdminBootstrap;
}

/** 前台 section：每个 section 只返回一个数据域，由页面/组件按需单独请求 */
export type SiteSection =
  | 'webConfig' | 'profile' | 'statis' | 'siteStartDate' | 'typedWords' | 'emojiBag'
  | 'swiper' | 'theme' | 'cateList' | 'tagList' | 'articleList' | 'articleDetail'
  | 'articleRandom' | 'articleHot' | 'articleArchive' | 'articleCalendar' | 'commentList'
  | 'recordList' | 'about' | 'visitorGeoList' | 'sponsorTiers' | 'sponsorRecords'
  | 'paymentChannels' | 'brandPartners' | 'album' | 'wall' | 'record' | 'friend' | 'footprint'
  | 'milestone' | 'fishpond' | 'echoes' | 'equipment' | 'resume' | 'my';

/** 后台 section：与 superadmin 各管理页面一一对应 */
export type AdminSection =
  | 'dashboard' | 'articles' | 'categories' | 'tags' | 'comments' | 'messages'
  | 'albums' | 'links' | 'visitors' | 'payments' | 'settings' | 'baidu' | 'indexnow' | 'slides' | 'resume' | 'profile'
  | 'records' | 'wall' | 'fishpond' | 'echoes' | 'footprints' | 'milestones'
  | 'equipments' | 'sponsors';

/** section 返回片段：admin 后台接口统一包在 admin 键下 */
export type SectionPayload = Partial<SiteBootstrap> & { admin?: Partial<AdminBootstrap> };

function sectionQuery(params?: Record<string, unknown>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export function fetchSiteSection(section: SiteSection, params?: Record<string, unknown>): Promise<SectionPayload> {
  return request<SectionPayload>(`/site/${section}${sectionQuery(params)}`);
}

/** 文章列表分页：筛选与页码都交给服务端，不再返回全站文章 */
export function fetchArticleList(params: ArticleListQuery = {}): Promise<ArticleListResult> {
  return request<ArticleListResult>(`/site/articleList${sectionQuery(params as Record<string, unknown>)}`);
}

/** 随机推荐：服务端限条返回，前端只负责展示 */
export function fetchArticleRandom(size = 6, excludeId = ''): Promise<{ articleRandomList: Article[] }> {
  return request<{ articleRandomList: Article[] }>(
    `/site/articleRandom${sectionQuery({ size, excludeId })}`
  );
}

/** 热门文章：按阅读数排序取前 N 条 */
export function fetchArticleHot(size = 5): Promise<{ articleHotList: Article[] }> {
  return request<{ articleHotList: Article[] }>(`/site/articleHot${sectionQuery({ size })}`);
}

export function fetchAdminSection(section: AdminSection): Promise<SectionPayload> {
  return request<SectionPayload>(`/admin/${section}`);
}

/** 后台列表分页结果：数据 + 分页读数 */
export interface AdminPageResult<T> {
  list: T[];
  pagination: ArticlePagination;
}

export interface AdminArticlePageQuery {
  page?: number;
  pageSize?: number;
  keyword?: string;
  status?: string;
}

export interface AdminPushPageQuery {
  channel: 'baidu' | 'indexnow';
  page?: number;
  pageSize?: number;
  keyword?: string;
  pushed?: 'all' | 'pending' | 'pushed';
}

/** 后台文章列表分页：筛选与页码交给数据库层 */
export function fetchAdminArticlePage(params: AdminArticlePageQuery): Promise<AdminPageResult<AdminArticle>> {
  return request<AdminPageResult<AdminArticle>>(`/admin/article-page${sectionQuery(params as Record<string, unknown>)}`);
}

/** 后台推送清单分页结果：附全站已推送总数 */
export interface AdminPushPageResult extends AdminPageResult<BaiduArticle> {
  pushedTotal: number;
}

/** 后台推送清单分页：频道区分百度/IndexNow */
export function fetchAdminPushPage(params: AdminPushPageQuery): Promise<AdminPushPageResult> {
  return request<AdminPushPageResult>(`/admin/push-page${sectionQuery(params as unknown as Record<string, unknown>)}`);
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
  /** 首页背景图：分别对应浅色 / 深色主题，写入 web_config */
  homeBgLight: string;
  homeBgDark: string;
  /** 工信部 ICP 备案号，写入 beian[0].label */
  icp: string;
  /** 公安网备案号，写入 beian[1].label */
  police: string;
  /** 页脚版权信息，写入 web_config.footer */
  copyright: string;
  /** 兼容字段：GitHub 链接统一由 social 管理，后台不单独提交；后端仍会在响应中返回 */
  github?: string;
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

/** 后台「关于我」按区块保存：区块名与前端 about 数据结构一致 */
export function saveAboutRequest(sections: Record<string, unknown>): Promise<{ saved: string[]; about: Record<string, unknown> }> {
  return request<{ saved: string[]; about: Record<string, unknown> }>('/admin/about', {
    method: 'PUT',
    body: JSON.stringify({ sections }),
  });
}

export function saveResumeRequest(sections: Record<string, unknown>): Promise<{ saved: string[]; resumeData: Record<string, unknown> }> {
  return request<{ saved: string[]; resumeData: Record<string, unknown> }>('/admin/resume', {
    method: 'PUT',
    body: JSON.stringify({ sections }),
  });
}

export function saveSlidesRequest(slides: Record<string, unknown>[]): Promise<{ saved: number; swiper: Record<string, unknown>[] }> {
  return request<{ saved: number; swiper: Record<string, unknown>[] }>('/admin/slides', {
    method: 'PUT',
    body: JSON.stringify({ slides }),
  });
}

/** 通用资源整表同步：row 按 id upsert，缺失行软删 */
export function syncResourceRequest(resource: string, rows: Record<string, unknown>[]): Promise<{ saved: number; resource: string }> {
  return request<{ saved: number; resource: string }>(`/admin/sync/${resource}`, {
    method: 'PUT',
    body: JSON.stringify({ rows }),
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

export function saveAiSettingsRequest(payload: AiSettingsPayload): Promise<{ aiSettings: AiSettings }> {
  return request<{ aiSettings: AiSettings }>('/config/ai', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/** 高德 Web 服务 Key 只在服务端加密保存；JSAPI Key / 安全密钥需明文下发，前端据此加载地图 */
export function saveAmapSettingsRequest(payload: AmapSettingsPayload): Promise<{ amapSettings: AmapSettings }> {
  return request<{ amapSettings: AmapSettings }>('/config/amap', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/** 百度站长 Token 只在服务端加密保存，请求与响应都不回传明文 */
export function saveBaiduTokenRequest(payload: { token: string; clearToken?: boolean }): Promise<{ baiduSettings: BaiduSettings }> {
  return request<{ baiduSettings: BaiduSettings }>('/admin/baidu/token', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/** 保存 sitemap 生成设置；生成结果由后端返回，前端不缓存文件 */
export function saveBaiduSitemapRequest(payload: BaiduSitemapPayload): Promise<{ baiduSettings: BaiduSettings }> {
  return request<{ baiduSettings: BaiduSettings }>('/admin/baidu/sitemap', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function generateBaiduSitemapRequest(): Promise<{
  baiduSettings: BaiduSettings;
  generated: { count: number; size: number; url: string };
}> {
  return request<{ baiduSettings: BaiduSettings; generated: { count: number; size: number; url: string } }>(
    '/admin/baidu/sitemap/generate',
    { method: 'POST' },
  );
}

export function pushBaiduRequest(payload: { ids: string[]; force?: boolean }): Promise<BaiduPushResult> {
  return request<BaiduPushResult>('/admin/baidu/push', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/** IndexNow 密钥只在服务端加密保存，明文不回传 */
export function saveIndexNowKeyRequest(payload: {
  key: string;
  clearKey?: boolean;
}): Promise<{ indexnowSettings: IndexNowSettings }> {
  return request<{ indexnowSettings: IndexNowSettings }>('/admin/indexnow/key', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function pushIndexNowRequest(payload: { urls: string[] }): Promise<IndexNowPushResult> {
  return request<IndexNowPushResult>('/admin/indexnow/push', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/** 保存单篇文章的 SEO 元数据（描述留空时前台回退到文章摘要） */
export function saveArticleSeoRequest(
  id: string,
  payload: { seoDescription: string; keywords: string },
): Promise<{ seoDescription: string; keywords: string }> {
  return request<{ seoDescription: string; keywords: string }>(`/article/${encodeURIComponent(id)}/seo`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export interface ArticleWritePayload {
  title: string;
  content: string;
  /** 本次上传的封面；留空时后端从正文提取首图 */
  cover: string;
  seoDescription: string;
  keywords: string;
  resource?: {
    kind?: 'file' | 'link';
    mode: 'free' | 'paid';
    key: string;
    name: string;
    size: number;
    link?: string;
  } | null;
  category: string;
  tags: string[];
  status: PublishStatus;
  top: boolean;
  author?: string;
}

export function createArticleRequest(payload: ArticleWritePayload): Promise<{ article: AdminArticle }> {
  return request<{ article: AdminArticle }>('/article', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateArticleRequest(id: string, payload: ArticleWritePayload): Promise<{ article: AdminArticle }> {
  return request<{ article: AdminArticle }>(`/article/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteArticleRequest(id: string): Promise<{ id: string }> {
  return request<{ id: string }>(`/article/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function setArticleTopRequest(id: string, top: boolean): Promise<{ id: string; top: boolean }> {
  return request<{ id: string; top: boolean }>(`/article/${encodeURIComponent(id)}/top`, {
    method: 'PUT',
    body: JSON.stringify({ top }),
  });
}

export interface CategoryPayload {
  name: string;
  slug: string;
  icon: string;
  desc: string;
  bgLight: string;
  bgDark: string;
  status: 'active' | 'hidden';
  showOnHome: boolean;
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

export type AdminRole = 'superadmin' | 'admin' | 'editor';

/** 后台账号（后端已剔除密码哈希，仅返回可展示字段） */
export interface AdminAccount {
  id: string;
  username: string;
  nickname: string;
  avatar: string;
  role: AdminRole;
  status: number;
  lastLogin: string;
  createTime: string;
}

export interface AdminAccountPayload {
  username: string;
  nickname: string;
  role: AdminRole;
  status: number;
  /** 新建必填；编辑留空表示保持原口令 */
  password: string;
}

export function fetchAdminAccounts(): Promise<{ accounts: AdminAccount[] }> {
  return request<{ accounts: AdminAccount[] }>('/admin/accounts');
}

export function createAccountRequest(payload: AdminAccountPayload): Promise<{ account: AdminAccount }> {
  return request<{ account: AdminAccount }>('/admin/account', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAccountRequest(id: string, payload: AdminAccountPayload): Promise<{ account: AdminAccount }> {
  return request<{ account: AdminAccount }>(`/admin/account/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteAccountRequest(id: string): Promise<{ id: string }> {
  return request<{ id: string }>(`/admin/account/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export interface UploadResult {
  url: string;
}

/** 访客头像库条目：由后端归一化后返回，url 均为本站 /image/ 地址 */
export interface GuestAvatar {
  id: string;
  url: string;
}

export interface GuestAvatarPayload {
  list: GuestAvatar[];
}

/** 公开读取头像库（登记弹窗与后台管理共用） */
export function fetchGuestAvatarsRequest(): Promise<GuestAvatarPayload> {
  return request<GuestAvatarPayload>('/guest-avatars');
}

export interface GuestAvatarUploadPayload {
  list: GuestAvatar[];
  added: number;
  errors: string[];
}

/** 后台批量上传：字段名必须为 files[]，否则 PHP 只保留最后一个同名字段 */
export function uploadGuestAvatarsRequest(files: File[]): Promise<GuestAvatarUploadPayload> {
  const body = new FormData();
  for (const file of files) body.append('files[]', file);
  return request<GuestAvatarUploadPayload>('/admin/guest-avatars/upload', { method: 'POST', body });
}

export function deleteGuestAvatarRequest(id: string): Promise<{ id: string }> {
  return request<{ id: string }>(`/admin/guest-avatars/${encodeURIComponent(id)}`, { method: 'DELETE' });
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

/** 文章资源上传：返回 key / 原始文件名 / 大小 / 下载路径 */
export interface ArticleResourceUploadResult {
  key: string;
  name: string;
  size: number;
  url: string;
}

export function uploadArticleResourceRequest(file: File): Promise<ArticleResourceUploadResult> {
  const body = new FormData();
  body.append('file', file);
  return request<ArticleResourceUploadResult>('/article/resource', { method: 'POST', body });
}

export function saveBrandRequest(payload: BrandConfig): Promise<BrandConfig> {
  return request<BrandConfig>('/config/brand', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/** 访客提交返回的审核状态：approved 直接展示，pending/spam 需后台处理 */
export type SubmitStatus = 'approved' | 'pending' | 'spam';
export interface SubmitResult {
  id: string;
  status: SubmitStatus;
}

export interface CommentPayload {
  articleId: string;
  nickname: string;
  email: string;
  content: string;
  avatar?: string;
  site?: string;
  parentId?: string | null;
  captchaId: string;
  captcha: string;
}

export interface WallPayload {
  name: string;
  content: string;
  avatar?: string;
  site?: string;
  captchaId: string;
  captcha: string;
}

export interface LinkPayload {
  name: string;
  url: string;
  avatar?: string;
  description?: string;
  email?: string;
}

export interface SponsorPayload {
  siteName: string;
  url: string;
  tierId: string;
  channel: PaymentChannel;
  device: 'pc' | 'h5';
}

/** 访客提交评论：公开接口，服务端按互动设置决定是否需要审核 */
export function submitCommentRequest(payload: CommentPayload): Promise<SubmitResult> {
  return request('/comment', {
    method: 'POST',
    headers: visitorHeaders(),
    body: JSON.stringify(payload),
  });
}

/** 访客提交留言 */
export function submitWallRequest(payload: WallPayload): Promise<SubmitResult> {
  return request('/wall', {
    method: 'POST',
    headers: visitorHeaders(),
    body: JSON.stringify(payload),
  });
}

/** 访客申请友链 */
export function submitLinkRequest(payload: LinkPayload): Promise<SubmitResult> {
  return request('/link', { method: 'POST', body: JSON.stringify(payload) });
}

/** 访客登记赞助：需已登记访客身份，token 随请求发送 */
/** 赞助下单：成功返回支付订单，支付成功后由服务端写入赞助名单 */
export function submitSponsorRequest(payload: SponsorPayload): Promise<PaymentOrderResult> {
  return request<PaymentOrderResult>('/sponsor', {
    method: 'POST',
    headers: visitorHeaders(),
    body: JSON.stringify(payload),
  });
}

export interface ArticleLikeState {
  articleId: string;
  liked: boolean;
  likeCount: number;
}

/** 查询当前访客的文章点赞状态 */
export function getArticleLikeStateRequest(articleId: string, visitorId: string): Promise<ArticleLikeState> {
  return request(
    `/article/${encodeURIComponent(articleId)}/like?visitorId=${encodeURIComponent(visitorId)}`,
  );
}

/** 点赞 / 取消点赞，服务端按 visitorId 幂等处理 */
export function setArticleLikeRequest(
  articleId: string,
  payload: { visitorId: string; action: 'like' | 'unlike' },
): Promise<ArticleLikeState> {
  return request(`/article/${encodeURIComponent(articleId)}/like`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/** 上报文章阅读数，服务端按 visitorId 去重 */
export function recordArticleViewRequest(
  articleId: string,
  visitorId: string,
): Promise<{ articleId: string; readCount: number }> {
  return request(`/article/${encodeURIComponent(articleId)}/view`, {
    method: 'POST',
    body: JSON.stringify({ visitorId }),
  });
}

export type AiWriteMode = 'outline' | 'article' | 'continue' | 'polish' | 'meta';

export interface AiStreamPayload {
  mode: AiWriteMode;
  prompt: string;
  title?: string;
  content?: string;
  /** 目标字数，仅控制正文篇幅 */
  wordCount?: number;
}

/** AI 生成的文章元数据：标题 / 标签 / 引言 / 关键词 */
export interface AiMetaResult {
  title: string;
  tags: string;
  abstract: string;
  keywords: string;
}

/** AI 编写（流式）：delta 逐块写入编辑器，error 由调用方抛出 */
export function aiWriteStreamRequest(
  payload: AiStreamPayload,
  onDelta: (chunk: string) => void,
  signal?: AbortSignal
): Promise<void> {
  return streamRequest(
    '/ai/write/stream',
    { method: 'POST', body: JSON.stringify(payload) },
    (event, data) => {
      if (event === 'delta') {
        const chunk = (data as { content?: unknown } | null)?.content;
        if (typeof chunk === 'string' && chunk !== '') onDelta(chunk);
      } else if (event === 'error') {
        const message = (data as { message?: unknown } | null)?.message;
        throw new Error(typeof message === 'string' && message !== '' ? message : 'AI 生成失败');
      }
    },
    signal
  );
}

/** AI 生成文章元数据：复用流式接口，拼齐全部 delta 后解析 JSON */
export async function aiWriteMetaRequest(payload: AiStreamPayload, signal?: AbortSignal): Promise<AiMetaResult> {
  let text = '';
  await aiWriteStreamRequest(payload, (chunk) => { text += chunk; }, signal);
  // 兼容模型偶发用 ```json ... ``` 包裹输出
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  const parsed = JSON.parse(cleaned) as Partial<AiMetaResult>;
  return {
    title: typeof parsed.title === 'string' ? parsed.title.trim() : '',
    tags: typeof parsed.tags === 'string' ? parsed.tags.trim() : '',
    abstract: typeof parsed.abstract === 'string' ? parsed.abstract.trim() : '',
    keywords: typeof parsed.keywords === 'string' ? parsed.keywords.trim() : '',
  };
}

/** 访客身份：独立于后台登录，token 只用于访客接口 */
export interface VisitorProfile {
  token: string;
  id: string;
  username?: string;
  nickname: string;
  avatar: string;
}

function visitorHeaders(): HeadersInit {
  const token = visitorToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** 账号密码登记访客身份（公开接口）：未注册自动注册，已注册校验密码 */
export function registerVisitorRequest(username: string, password: string, avatar: string): Promise<VisitorProfile> {
  return request<VisitorProfile>('/visitor/register', {
    method: 'POST',
    body: JSON.stringify({ username, password, avatar }),
  });
}

/** 读取当前访客档案：token 优先、IP 兜底；token 失效时服务端会回签新 token */
export function fetchVisitorRequest(): Promise<VisitorProfile> {
  return request<VisitorProfile>('/visitor/me', { headers: visitorHeaders() });
}

/* ---------------- 付费资源订单 ---------------- */

/** 创建支付订单：微信返回二维码链接，支付宝返回自动提交表单 */
export function createPaymentOrderRequest(
  articleId: string,
  channel: PaymentChannel,
  device: 'pc' | 'h5' = 'pc'
): Promise<PaymentOrderResult> {
  return request<PaymentOrderResult>('/payment/order', {
    method: 'POST',
    headers: visitorHeaders(),
    body: JSON.stringify({ articleId, channel, device }),
  });
}

/** 查询订单状态：前端轮询确认支付结果 */
export function queryPaymentOrderRequest(orderNo: string): Promise<PaymentOrderStatus> {
  return request<PaymentOrderStatus>(`/payment/order/${encodeURIComponent(orderNo)}`, {
    headers: visitorHeaders(),
  });
}

/** 支付配置视图：按管理端要求回显已配置值（含密钥明文，仅可信网络下使用） */
export interface PaymentSettingsView {
  wechat: {
    enabled: boolean;
    configured: boolean;
    mchid: string;
    appid: string;
    serialNo: string;
    publicKeyId: string;
    publicKey: string;
    privateKey: string;
    apiV3Key: string;
    notifyUrl: string;
    updatedAt: string;
  };
  alipay: {
    enabled: boolean;
    configured: boolean;
    appId: string;
    publicKey: string;
    privateKey: string;
    notifyUrl: string;
    returnUrl: string;
    updatedAt: string;
  };
}

export interface PaymentSettingsPayload {
  wechat: {
    enabled: boolean;
    mchid: string;
    appid: string;
    serialNo: string;
    publicKeyId: string;
    publicKey: string;
    notifyUrl: string;
    privateKey: string;
    clearPrivateKey?: boolean;
    apiV3Key: string;
    clearApiV3Key?: boolean;
  };
  alipay: {
    enabled: boolean;
    appId: string;
    publicKey: string;
    notifyUrl: string;
    returnUrl: string;
    privateKey: string;
    clearPrivateKey?: boolean;
  };
}

export function savePaymentSettingsRequest(payload: PaymentSettingsPayload): Promise<{ paymentSettings: PaymentSettingsView }> {
  return request('/config/payment', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export type { AdminPaymentOrder } from '@/data/admin';
