import { siteData } from '@/stores/siteState';

export interface MyInfoOne {
  name: string;
  avatar: string;
  bg: string;
  signature: string;
  tags: string[];
  social: { name: string; icon: string; url: string }[];
}

export interface MyInfoTwo {
  title: string;
  paragraphs: string[];
  stats: { label: string; value: number; suffix: string }[];
}

export interface CharacterItem {
  name: string;
  value: number;
  color: string;
}

export interface Mbti {
  type: string;
  title: string;
  desc: string;
  image: string;
}

export interface GoalItem {
  id: string;
  title: string;
  desc: string;
  progress: number;
  color: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  category: string;
  desc: string;
  cover: string;
  tags: string[];
  url: string;
}

export interface ProjectList {
  categories: string[];
  items: ProjectItem[];
}

export interface MapMarker {
  name: string;
  value: [number, number];
  desc: string;
}

export function getMyInfoOne(): MyInfoOne {
  return (siteData.about.infoOne ?? {}) as MyInfoOne;
}

export function getMyInfoTwo(): MyInfoTwo {
  return (siteData.about.infoTwo ?? {}) as MyInfoTwo;
}

export function getCharacterList(): CharacterItem[] {
  return (siteData.about.characterList ?? []) as CharacterItem[];
}

export function getMbti(): Mbti {
  return (siteData.about.mbti ?? {}) as Mbti;
}

export function getGoalList(): GoalItem[] {
  return (siteData.about.goalList ?? []) as GoalItem[];
}

export function getTechnologyList(): { name: string; icon: string }[] {
  return (siteData.about.technologyList ?? []) as { name: string; icon: string }[];
}

export function getProjectList(): ProjectList {
  // 异步数据未到达时返回完整空结构，避免调用方读取 items/categories 得到 undefined
  const raw = (siteData.about.projectList ?? {}) as Partial<ProjectList>;
  return {
    categories: raw.categories ?? [],
    items: raw.items ?? [],
  };
}

export function getMapMarkers(): MapMarker[] {
  return (siteData.about.mapMarkers ?? []) as MapMarker[];
}

/** 热力图按文章真实创建时间统计，没有任何预置数据。 */
export function getCalendarData(): { date: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const article of siteData.articleList) {
    const date = article.createTime.slice(0, 10);
    counts.set(date, (counts.get(date) ?? 0) + 1);
  }
  const days: { date: string; count: number }[] = [];
  const today = new Date();
  for (let i = 363; i >= 0; i--) {
    const day = new Date(today);
    day.setDate(day.getDate() - i);
    const date = day.toISOString().slice(0, 10);
    days.push({ date, count: counts.get(date) ?? 0 });
  }
  return days;
}
