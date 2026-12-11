import { onMounted, reactive, toRefs } from 'vue';
import type { AdminSection, SiteSection } from '@/api/site';
import { loadSection } from '@/stores/siteState';

type SectionPath = `site/${SiteSection}` | `admin/${AdminSection}`;

/**
 * 页面级数据加载：每个页面挂载时单独请求自己的接口。
 * 返回 loading / error 供页面按需展示，reload 供手动重试。
 */
export function useSection(path: SectionPath) {
  const [group, section] = path.split('/') as ['site' | 'admin', string];
  const state = reactive({ loading: false, error: '' });

  const load = async () => {
    state.loading = true;
    state.error = '';
    try {
      if (group === 'site') {
        await loadSection('site', section as SiteSection);
      } else {
        await loadSection('admin', section as AdminSection);
      }
    } catch (error) {
      state.error = error instanceof Error ? error.message : '数据加载失败';
    } finally {
      state.loading = false;
    }
  };

  onMounted(load);

  return { ...toRefs(state), reload: load };
}

/**
 * 多数据域加载：每个 section 仍是独立请求，这里只统一 loading / error 状态。
 */
export function useSections(paths: SectionPath[]) {
  const state = reactive({ loading: false, error: '' });

  const load = async () => {
    state.loading = true;
    state.error = '';
    try {
      await Promise.all(paths.map((path) => {
        const [group, section] = path.split('/') as ['site' | 'admin', string];
        return group === 'site'
          ? loadSection('site', section as SiteSection)
          : loadSection('admin', section as AdminSection);
      }));
    } catch (error) {
      state.error = error instanceof Error ? error.message : '数据加载失败';
    } finally {
      state.loading = false;
    }
  };

  onMounted(load);

  return { ...toRefs(state), reload: load };
}
