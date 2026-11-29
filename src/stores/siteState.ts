import { reactive } from 'vue';
import { fetchBootstrap, type SiteBootstrap } from '@/api/site';

function emptyData(): SiteBootstrap {
  return {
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

export async function loadSiteData(): Promise<void> {
  siteState.loading = true;
  siteState.error = '';
  try {
    const data = await fetchBootstrap();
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
    siteState.loaded = true;
  } catch (error) {
    siteState.error = error instanceof Error ? error.message : '数据加载失败';
  } finally {
    siteState.loading = false;
  }
}
