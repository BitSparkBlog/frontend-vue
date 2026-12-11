import { siteData } from '@/stores/siteState';
import type { Article } from '@/types';

/**
 * 兼容旧版聚合 section 的列表引用。
 * 新页面不再依赖它：首页/分类/标签走分页接口，详情/随机/归档各有独立接口。
 */
export const articleList = siteData.articleList as Article[];

/** 按月归档由后端 articleArchive 接口聚合后下发 */
export function getArchive() {
  return siteData.articleArchive;
}
