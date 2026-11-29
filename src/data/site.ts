import { siteData } from '@/stores/siteState';
import type { Cate, Statis, Tag, WebConfig } from '@/types';

/** 数据适配层：仅暴露接口返回的数据，不提供任何静态兜底。 */
export const webConfig = siteData.webConfig as WebConfig;
export const cateList = siteData.cateList as Cate[];
export const tagList = siteData.tagList as Tag[];
export const statis = siteData.statis as Statis;

export function getSiteStartDate(): string {
  return siteData.siteStartDate;
}
