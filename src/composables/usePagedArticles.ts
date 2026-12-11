import { reactive, toRefs, watch } from 'vue';
import { fetchArticleList, type ArticleListQuery } from '@/api/site';
import type { Article } from '@/types';

/**
 * 文章分页列表：页码、筛选条件与每页条数都交给服务端。
 * query 返回的对象只描述筛选条件，不应包含 page / pageSize。
 */
export function usePagedArticles(query: () => ArticleListQuery, pageSize: () => number) {
  const state = reactive({
    articles: [] as Article[],
    page: 1,
    pageSize: 0,
    total: 0,
    totalPages: 0,
    loading: false,
    error: '',
  });

  let requestId = 0;
  const load = async () => {
    const current = ++requestId;
    state.loading = true;
    state.error = '';
    try {
      const result = await fetchArticleList({
        ...query(),
        page: state.page,
        pageSize: Math.max(1, pageSize()),
      });
      if (current !== requestId) return;
      state.articles = result.articleList;
      state.total = result.articlePagination.total;
      state.totalPages = result.articlePagination.totalPages;
      state.pageSize = result.articlePagination.pageSize;
      if (state.totalPages > 0 && state.page > state.totalPages) {
        state.page = state.totalPages;
      }
    } catch (error) {
      if (current !== requestId) return;
      state.articles = [];
      state.total = 0;
      state.totalPages = 0;
      state.error = error instanceof Error ? error.message : '文章列表加载失败';
    } finally {
      if (current === requestId) state.loading = false;
    }
  };

  const queryKey = () => JSON.stringify(query());
  // 筛选条件或每页条数变化必须回到第一页；页码变化只重新取数
  watch([queryKey, pageSize], () => {
    state.page = 1;
  });
  watch([queryKey, pageSize, () => state.page], load, { immediate: true });

  return {
    ...toRefs(state),
    reload: load,
    go: (page: number) => {
      state.page = Math.max(1, page);
    },
  };
}
