/* ------------------------------------------------------------------
 * 通用响应结构（对齐源站 src/types/app/response）
 * ------------------------------------------------------------------ */
export interface Paginate<T> {
  records: T[];
  total: number;
  size: number;
  current: number;
  pages: number;
}

export interface FilterData {
  key: string;
  value: string | number;
  label?: string;
}

/* ------------------------------------------------------------------
 * 文章
 * ------------------------------------------------------------------ */
export interface ArticleConfig {
  type?: string;
  status?: string;
  cover?: string;
  top?: boolean;
  [key: string]: unknown;
}

/** 文章附加资源：mode=free/paid；paid 需金额与已购订单才可下载 */
export interface ArticleResource {
  /** file=上传文件，link=外部链接；旧数据缺省按 file 处理 */
  kind?: 'file' | 'link';
  mode: 'free' | 'paid';
  key: string;
  name: string;
  size: number;
  /** 付费金额，单位：分 */
  amountCent: number;
  /** 链接型资源地址；付费链接由解锁接口校验后返回，前台数据里为空 */
  link?: string;
  url: string;
}

/** 支付渠道 */
export type PaymentChannel = 'wechat' | 'alipay';

/** 公开支付通道状态：仅含「已启用且配置完整」的通道，不含任何商户/密钥信息 */
export interface PaymentChannels {
  wechat: boolean;
  alipay: boolean;
}

/** 创建支付订单返回：微信返回二维码链接，支付宝返回可提交的自动表单 */
export interface PaymentOrderResult {
  orderNo: string;
  status: 'pending' | 'paid';
  paid?: boolean;
  message?: string;
  channel?: PaymentChannel;
  payType?: 'qrcode' | 'form';
  codeUrl?: string;
  formHtml?: string;
  amountCent?: number;
}

/** 订单状态查询结果 */
export interface PaymentOrderStatus {
  orderNo: string;
  status: 'pending' | 'paid' | 'closed';
  paid: boolean;
  amountCent: number;
  channel: PaymentChannel;
}

export interface Article {
  id: string;
  title: string;
  abstract?: string;
  /** 页面级 SEO；description 留空时前台回退到 abstract */
  seoDescription?: string;
  keywords?: string;
  resource?: ArticleResource | null;
  content?: string;
  cover?: string;
  createTime: string;
  updateTime?: string;
  cateList?: Cate[];
  tagList?: Tag[];
  config?: ArticleConfig;
  readCount?: number;
  likeCount?: number;
  shareCount?: number;
  commentCount?: number;
  isEncrypt?: boolean;
  password?: string;
  /** 后台置顶标记：数据库 is_top 经 camel() 输出（0/1 或 boolean） */
  isTop?: boolean | number | string;
}

export interface Cate {
  id: string;
  name: string;
  url?: string;
  icon?: string;
  description?: string;
  /** 分类页 Hero 背景：按主题区分 */
  bgLight?: string;
  bgDark?: string;
  articleCount?: number;
  order?: number;
  /** 后台开关：是否在首页分类入口显示 */
  showOnHome?: boolean;
  children?: Cate[];
}

export interface Tag {
  id: string;
  name: string;
  color?: string;
  articleCount?: number;
}

/* ------------------------------------------------------------------
 * 评论
 * ------------------------------------------------------------------ */
export interface Comment {
  id: string;
  content: string;
  createTime: string;
  avatar?: string;
  nickname: string;
  email?: string;
  site?: string;
  address?: string;
  browser?: string;
  system?: string;
  articleId?: string;
  parentId?: string | null;
  likeCount?: number;
  children?: Comment[];
}

/* ------------------------------------------------------------------
 * 相册
 * ------------------------------------------------------------------ */
export interface Album {
  id: string;
  name: string;
  cover?: string;
  description?: string;
  createTime?: string;
  photoCount?: number;
  photos?: Photo[];
}

export interface Photo {
  id: string;
  url: string;
  title?: string;
  description?: string;
  width?: number;
  height?: number;
}

/* ------------------------------------------------------------------
 * 留言墙
 * ------------------------------------------------------------------ */
export interface Wall {
  id: string;
  content: string;
  name: string;
  avatar?: string;
  color?: number;
  createTime: string;
  site?: string;
  address?: string;
}

/* ------------------------------------------------------------------
 * 闪念 / 说说
 * ------------------------------------------------------------------ */
export interface RecordItem {
  id: string;
  content: string;
  createTime: string;
  images?: string[];
  mood?: string;
  location?: string;
  likeCount?: number;
  commentCount?: number;
  comments?: RecordComment[];
}

export interface RecordComment {
  id: string;
  nickname: string;
  avatar?: string;
  content: string;
  createTime: string;
}

/* ------------------------------------------------------------------
 * 友链
 * ------------------------------------------------------------------ */
export interface Web {
  id: string;
  name: string;
  url: string;
  avatar?: string;
  description?: string;
  email?: string;
}

/* ------------------------------------------------------------------
 * 赞助
 * ------------------------------------------------------------------ */
export interface SponsorTier {
  id: string;
  name: string;
  price: string;
  amount: number;
  color: string;
  icon: string;
  desc: string;
  rights: string[];
  hot?: boolean;
}

export interface SponsorRecord {
  id: string;
  name: string;
  avatar?: string;
  amount: number;
  tier: string;
  url?: string;
  time: string;
  message?: string;
}

export interface BrandPartner {
  id: string;
  name: string;
  logo: string;
  url?: string;
}

/* ------------------------------------------------------------------
 * 足迹
 * ------------------------------------------------------------------ */
export interface Footprint {
  id: string;
  title: string;
  description?: string;
  address: string;
  longitude: number;
  latitude: number;
  cover?: string;
  images?: string[];
  createTime: string;
}

/* ------------------------------------------------------------------
 * 里程碑
 * ------------------------------------------------------------------ */
export interface Milestone {
  id: string;
  title: string;
  date: string;
  description?: string;
  tag?: string;
  icon?: string;
  color?: string;
  images?: string[];
}

/* ------------------------------------------------------------------
 * 装备
 * ------------------------------------------------------------------ */
export interface Equipment {
  id: string;
  name: string;
  description?: string;
  price: number;
  cover?: string;
  color?: string;
  category?: string;
  buyTime?: string;
}

/* ------------------------------------------------------------------
 * 鱼塘（RSS 聚合）
 * ------------------------------------------------------------------ */
export interface Rss {
  id: string;
  title: string;
  link: string;
  author?: string;
  avatar?: string;
  cover?: string;
  description?: string;
  createTime: string;
  source?: string;
}

/* ------------------------------------------------------------------
 * 回声（评论聚合）
 * ------------------------------------------------------------------ */
export interface Echo {
  id: string;
  nickname: string;
  avatar?: string;
  content: string;
  articleTitle?: string;
  articleId?: string;
  createTime: string;
  tone?: number;
}

/* ------------------------------------------------------------------
 * 简历
 * ------------------------------------------------------------------ */
export interface ResumeEducation {
  school: string;
  major: string;
  degree: string;
  period: string;
  achievements: string[];
}

export interface ResumeLink {
  label: string;
  url: string;
  icon?: string;
}

export interface Resume {
  personalInfo: {
    name: string;
    title: string;
    age: string;
    location: string;
    avatar: string;
    contact: { phone: string; email: string; github: string };
  };
  advantages: string[];
  links: ResumeLink[];
  skills: string[];
  workExperience: {
    company: string;
    position: string;
    period: string;
    responsibilities: string[];
  }[];
  projects: {
    name: string;
    role: string;
    period: string;
    description?: string[];
    techStack?: string | { frontend?: string; backend?: string; deployment?: string };
    highlights?: string[];
    challenges?: string[];
    achievements?: string[];
    repositories?: { name?: string; url?: string }[];
  }[];
  education: ResumeEducation[];
}

/* ------------------------------------------------------------------
 * 站长信息 / 站点配置
 * ------------------------------------------------------------------ */
/** 备案条目：icp = 工信部备案，police = 公安联网备案 */
export interface BeianItem {
  type: 'icp' | 'police';
  /** 备案号文本，如「豫ICP备2025137014号」 */
  label: string;
  /** 点击跳转的官方查询地址 */
  url: string;
  /** 悬停提示 */
  title?: string;
}

/** 统一个人资料：系统设置页集中维护，接口同步到前台各展示位 */
export interface Profile {
  name: string;
  avatar: string;
  age: string;
  title: string;
  role: string;
  location: string;
  email: string;
  github: string;
  phone: string;
  signature: string;
  bio: string;
  tags: string[];
  /** 家的坐标，足迹地图飞线起点 */
  homeLongitude: number | null;
  homeLatitude: number | null;
}

export interface WebConfig {
  name: string;
  title: string;
  subtitle: string;
  /** 站点地址，友链交换用的本站信息 */
  siteUrl: string;
  /** SEO 描述，写入 meta[name="description"] */
  seoDescription: string;
  /** SEO 关键词，写入 meta[name="keywords"] */
  keywords: string;
  /** 首页背景图：浅色 / 深色主题各一张，未设置时沿用内置背景 */
  homeBgLight?: string;
  homeBgDark?: string;
  logo: string;
  logoDark: string;
  /** 站点 favicon，空值时沿用 index.html 的默认 /favicon.ico */
  favicon: string;
  avatar: string;
  /** 职业身份标签，如「全栈开发者」 */
  role: string;
  /** 所在地，如「河南 · 中国」 */
  location: string;
  /** 联系邮箱 */
  email: string;
  /** 站长简介，卡片内两行截断 */
  bio: string;
  footer: string;
  /** 备案信息（工信部备案 / 公安备案） */
  beian: BeianItem[];
  powered: string;
  social: { name: string; url: string; icon: string; type?: 'link' | 'image'; image?: string }[];
}

export interface Statis {
  articleCount: number;
  commentCount: number;
  cateCount: number;
  friendCount: number;
  tagCount: number;
  totalWords: number;
  runDays: number;
}
