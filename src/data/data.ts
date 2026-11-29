import { siteData } from '@/stores/siteState';
import type {
  Album,
  BrandPartner,
  Comment,
  Echo,
  Equipment,
  Footprint,
  Milestone,
  RecordItem,
  Rss,
  SponsorRecord,
  SponsorTier,
  Wall,
  Web,
} from '@/types';

export const commentList = siteData.commentList as Comment[];
export const albumList = siteData.albumList as Album[];
export const wallList = siteData.wallList as Wall[];
export const recordList = siteData.recordList as RecordItem[];
export const friendList = siteData.friendList as Web[];
export const sponsorTiers = siteData.sponsorTiers as SponsorTier[];
export const sponsorRecords = siteData.sponsorRecords as SponsorRecord[];
export const brandPartners = siteData.brandPartners as BrandPartner[];
export const footprintList = siteData.footprintList as Footprint[];
export const milestoneList = siteData.milestoneList as Milestone[];
export const equipmentList = siteData.equipmentList as Equipment[];
export const rssList = siteData.rssList as Rss[];
export const echoList = siteData.echoList as Echo[];

export function getPhotos(albumId: string | number) {
  const album = albumList.find((item) => String(item.id) === String(albumId));
  return album?.photos ?? [];
}
