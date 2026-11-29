import { siteData } from '@/stores/siteState';
import type { Article } from '@/types';

export const articleList = siteData.articleList as Article[];

export function getArticleById(id: string | number): Article | undefined {
  return articleList.find((item) => String(item.id) === String(id));
}

export function getHomeArticles(): Article[] {
  return articleList.filter((item) => item.config?.status !== 'no_home');
}

export function getArticlesByCate(cateId: string | number): Article[] {
  return articleList.filter((item) => item.cateList?.some((cate) => String(cate.id) === String(cateId)));
}

export function getArticlesByTag(tagId: string | number): Article[] {
  return articleList.filter((item) => item.tagList?.some((tag) => String(tag.id) === String(tagId)));
}

export function getHotArticles(size = 5): Article[] {
  return [...articleList].sort((a, b) => (b.readCount ?? 0) - (a.readCount ?? 0)).slice(0, size);
}

export function getRandomArticles(size = 6): Article[] {
  const copy = [...articleList];
  const result: Article[] = [];
  while (result.length < size && copy.length) {
    result.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  }
  return result;
}

export function getAdjacentArticle(id: string | number) {
  const index = articleList.findIndex((item) => String(item.id) === String(id));
  return {
    prev: index > 0 ? articleList[index - 1] : undefined,
    next: index >= 0 && index < articleList.length - 1 ? articleList[index + 1] : undefined,
  };
}

export function getArchive() {
  const groups = new Map<string, Article[]>();
  for (const article of articleList) {
    const key = article.createTime.slice(0, 7);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(article);
  }
  return [...groups.entries()]
    .map(([key, list]) => ({
      year: Number(key.slice(0, 4)),
      month: Number(key.slice(5, 7)),
      label: `${key.slice(0, 4)} 年 ${key.slice(5, 7)} 月`,
      articles: [...list].sort((a, b) => (a.createTime < b.createTime ? 1 : -1)),
      words: list.reduce((sum, item) => sum + (item.content?.replace(/\s+/g, '').length ?? 0), 0),
    }))
    .sort((a, b) => (a.label < b.label ? 1 : -1));
}
