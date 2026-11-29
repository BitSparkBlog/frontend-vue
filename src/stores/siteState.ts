import { reactive } from 'vue';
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
      adminActivities: [],
      adminSettings: [],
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

/** 把接口片段并入单一数据源；数组用 splice 保持 @/data 导出的引用不变 */
function mergeSection(data: SectionPayload): void {
  const target = siteData as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(data)) {
    const current = target[key];
    if (Array.isArray(current) && Array.isArray(value)) {
      current.splice(0, current.length, ...value);
      continue;
    }
    if ((key === 'admin' || key === 'about') && current && value && typeof current === 'object' && typeof value === 'object') {
      const currentGroup = current as Record<string, unknown>;
      for (const [subKey, subValue] of Object.entries(value as Record<string, unknown>)) {
        const subCurrent = currentGroup[subKey];
        if (Array.isArray(subCurrent) && Array.isArray(subValue)) {
          subCurrent.splice(0, subCurrent.length, ...subValue);
        } else if (subCurrent && typeof subCurrent === 'object' && subValue && typeof subValue === 'object' && !Array.isArray(subValue)) {
          Object.assign(subCurrent, subValue);
        } else {
          currentGroup[subKey] = subValue;
        }
      }
      continue;
    }
    if (current && typeof current === 'object' && value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(current, value);
    } else {
      target[key] = value;
    }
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

/** 保存个人资料后，同步前台各展示位（与后端 bootstrap 的覆盖规则保持一致） */
export function applyProfile(profile: SiteBootstrap['profile']): void {
  Object.assign(siteData.profile, profile);

  const web = siteData.webConfig as unknown as Record<string, unknown>;
  const source = profile as unknown as Record<string, unknown>;
  for (const key of ['name', 'avatar', 'role', 'location', 'email', 'bio']) {
    if (source[key] !== undefined) web[key] = source[key];
  }
  if (profile.signature !== undefined) web.subtitle = profile.signature;

  const infoOne = siteData.about.infoOne as Record<string, unknown> | undefined;
  if (infoOne) {
    infoOne.name = profile.name;
    infoOne.avatar = profile.avatar;
    infoOne.signature = profile.signature;
    infoOne.tags = profile.tags;
  }
  const mbti = siteData.about.mbti as Record<string, unknown> | undefined;
  if (mbti && profile.mbtiType !== undefined) {
    mbti.type = profile.mbtiType;
    mbti.title = profile.mbtiTitle;
  }

  const personal = (siteData.resumeData as unknown as Record<string, unknown>).personalInfo as Record<string, unknown> | undefined;
  if (personal && profile.title !== undefined) {
    personal.title = profile.title;
    personal.name = profile.name;
    personal.age = profile.age;
    personal.location = profile.location;
    personal.avatar = profile.avatar;
    const contact = personal.contact as Record<string, unknown>;
    contact.email = profile.email;
    contact.github = profile.github;
    contact.phone = profile.phone;
  }
}
