import { reactive } from 'vue';
import type { RouteLocationNormalized } from 'vue-router';
import {
  fetchSiteSection,
  fetchAdminSection,
  type AdminSection,
  type SectionPayload,
  type SiteBootstrap,
  type SiteSection,
} from '@/api/site';

function emptyData(): SiteBootstrap {
  return {
    profile: {} as SiteBootstrap['profile'],
    webConfig: {} as SiteBootstrap['webConfig'],
    baiduSettings: {
      configured: false,
      siteUrl: '',
      updatedAt: '',
      sitemap: {
        perPage: 1000,
        includeCate: true,
        includeTag: false,
        includePages: true,
        generatedAt: '',
        url: '',
        count: 0,
        size: 0,
      },
    },
    baiduArticles: [],
    statis: {} as SiteBootstrap['statis'],
    siteStartDate: '',
    typedWords: [],
    emojiBag: [],
    swiper: [],
    theme: {},
    cateList: [],
    tagList: [],
    articleList: [],
    commentList: [],
    wallList: [],
    visitorGeoList: [],
    echoList: [],
    recordList: [],
    friendList: [],
    sponsorTiers: [],
    sponsorRecords: [],
    brandPartners: [],
    footprintList: [],
    milestoneList: [],
    equipmentList: [],
    rssList: [],
    albumList: [],
    resumeData: {} as SiteBootstrap['resumeData'],
    about: {
      infoOne: {},
      infoTwo: {},
      characterList: [],
      mbti: {},
      goalList: [],
      technologyList: [],
      projectList: {},
      mapMarkers: [],
    },
    admin: {
      adminStats: [],
      trafficTrend: [],
      categoryDistribution: [],
      adminArticles: [],
      adminCategories: [],
      adminTags: [],
      adminComments: [],
      adminMessages: [],
      adminAlbums: [],
      adminLinks: [],
      adminVisitors: [],
      adminPaymentOrders: [],
      adminActivities: [],
      adminSettings: [],
      adminAiSettings: {} as SiteBootstrap['admin']['adminAiSettings'],
      amapSettings: {} as SiteBootstrap['admin']['amapSettings'],
      paymentSettings: {} as SiteBootstrap['admin']['paymentSettings'],
    },
  };
}

/** 站点数据单一来源：接口返回什么就展示什么，不提供任何虚拟数据兜底 */
export const siteData = reactive<SiteBootstrap>(emptyData());

export const siteState = reactive({
  loading: false,
  loaded: false,
  error: '',
});

/** 单个字段并入：数组 splice / 对象递归，保持 @/data 导出的引用不变 */
function mergeValue(group: Record<string, unknown>, key: string, value: unknown): void {
  const current = group[key];
  if (Array.isArray(current) && Array.isArray(value)) {
    current.splice(0, current.length, ...value);
    return;
  }
  if (current && typeof current === 'object' && value && typeof value === 'object' && !Array.isArray(value)) {
    mergeGroup(current as Record<string, unknown>, value as Record<string, unknown>);
    return;
  }
  group[key] = value;
}

function mergeGroup(group: Record<string, unknown>, value: Record<string, unknown>): void {
  for (const [key, subValue] of Object.entries(value)) {
    mergeValue(group, key, subValue);
  }
}

/** 把接口片段并入单一数据源 */
function mergeSection(data: SectionPayload): void {
  const target = siteData as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(data)) {
    if (key === 'admin' && value && typeof value === 'object' && !Array.isArray(value)) {
      // admin 接口统一包在 admin 键下，但其中不少键（sponsorTiers / footprintList /
      // swiper / about ...）属于前台数据源的顶层字段。按顶层是否已声明该键决定落点，
      // 否则数据会堆进 siteData.admin，而 @/data 导出的顶层引用一直是空数组。
      const adminGroup = target.admin as Record<string, unknown>;
      for (const [subKey, subValue] of Object.entries(value as Record<string, unknown>)) {
        const group = Object.prototype.hasOwnProperty.call(target, subKey) ? target : adminGroup;
        mergeValue(group, subKey, subValue);
      }
      continue;
    }
    mergeValue(target, key, value);
  }
}

/** 全站启动：只取壳层组件（页头/侧栏/页脚/搜索）需要的公共数据 */
export async function loadBase(): Promise<void> {
  siteState.loading = true;
  siteState.error = '';
  try {
    const [base, shell] = await Promise.all([
      fetchSiteSection('base'),
      fetchSiteSection('shell'),
    ]);
    mergeSection(base);
    mergeSection(shell);
    siteState.loaded = true;
  } catch (error) {
    siteState.error = error instanceof Error ? error.message : '数据加载失败';
  } finally {
    siteState.loading = false;
  }
}

/** 页面/版块按需取数；每次进入页面都会拉取，保证与数据库一致 */
export async function loadSection(group: 'site', section: SiteSection): Promise<void>;
export async function loadSection(group: 'admin', section: AdminSection): Promise<void>;
export async function loadSection(group: 'site' | 'admin', section: string): Promise<void> {
  const data = group === 'site'
    ? await fetchSiteSection(section as SiteSection)
    : await fetchAdminSection(section as AdminSection);
  mergeSection(data);
}

/** 标题路由信息：同时兼容守卫里的 RouteLocationNormalized 与组件里的 useRoute() */
type TitleRoute = Pick<RouteLocationNormalized, 'name' | 'params' | 'meta'>;

/** 页面段标题：分类页 / 文章页用实际名称，其余沿用路由 meta.title */
export function sectionTitle(route: TitleRoute): string {
  const fallback = typeof route.meta.title === 'string' ? route.meta.title : '';
  const id = String(route.params.id ?? '');

  if (route.name === 'cate') {
    for (const item of siteData.cateList) {
      if (item.id === id) return item.name || fallback;
      const child = item.children?.find((c) => c.id === id);
      if (child) return child.name || fallback;
    }
  }
  if (route.name === 'article') {
    const article = siteData.articleList.find((item) => String(item.id) === id);
    if (article) return article.title || fallback;
  }
  return fallback;
}

/** 统一浏览器标题：页面段 · 站点标题 · 副标题 */
export function applyDocumentTitle(route: TitleRoute): void {
  const title = siteData.webConfig.title || '';
  const subtitle = siteData.webConfig.subtitle || '';
  document.title = [sectionTitle(route), title, subtitle].filter(Boolean).join(' · ') || 'BitSpark';
}

/** 保存个人资料后，同步前台各展示位（与后端 bootstrap 的覆盖规则保持一致） */
export function applyProfile(profile: SiteBootstrap['profile']): void {
  Object.assign(siteData.profile, profile);

  const web = siteData.webConfig as unknown as Record<string, unknown>;
  const source = profile as unknown as Record<string, unknown>;
  for (const key of ['name', 'avatar', 'role', 'location', 'email', 'bio']) {
    if (source[key] !== undefined) web[key] = source[key];
  }

  const infoOne = siteData.about.infoOne as Record<string, unknown> | undefined;
  if (infoOne) {
    infoOne.name = profile.name;
    infoOne.avatar = profile.avatar;
    infoOne.signature = profile.signature;
    infoOne.tags = profile.tags;
  }
  // 与后端 profileData 的兜底规则一致：personalInfo 缺失时也要从个人资料生成，
  // 否则保存个人资料后 /resume 的 hero 仍为空。
  const resume = siteData.resumeData as unknown as Record<string, unknown>;
  if (!resume.personalInfo || typeof resume.personalInfo !== 'object') {
    resume.personalInfo = {};
  }
  const personal = resume.personalInfo as Record<string, unknown>;
  if (!personal.contact || typeof personal.contact !== 'object') {
    personal.contact = {};
  }
  const contact = personal.contact as Record<string, unknown>;
  for (const key of ['title', 'name', 'age', 'location', 'avatar']) {
    if (profile[key as keyof typeof profile] !== undefined && (personal[key] ?? '') === '') {
      personal[key] = profile[key as keyof typeof profile];
    }
  }
  for (const key of ['email', 'github', 'phone'] as const) {
    if (profile[key] !== undefined && (contact[key] ?? '') === '') {
      contact[key] = profile[key];
    }
  }
}
