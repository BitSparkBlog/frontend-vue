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

export function fetchBootstrap(): Promise<SiteBootstrap> {
  return request<SiteBootstrap>('/bootstrap');
}

export function saveProfileRequest(profile: Profile): Promise<Profile> {
  return request<Profile>('/config/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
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
