import { defineStore } from 'pinia';

interface ConfigState {
  isDark: boolean;
  /** 首页轮播是否全屏 */
  fullImage: boolean;
  /** 首页文章布局：classics | card | waterfall */
  homeLayout: 'classics' | 'card' | 'waterfall';
  /** 主题切换过渡动画是否开启 */
  themeTransition: boolean;
  /** 移动端抽屉 */
  sidebarOpen: boolean;
  /** 浮动按钮展开 */
  floatOpen: boolean;
  /** 全局搜索 */
  searchOpen: boolean;
}

const STORAGE_KEY = 'config_storage';

function loadState(): Partial<ConfigState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed?.state ?? parsed ?? {};
  } catch {
    return {};
  }
}

export const useConfigStore = defineStore('config_storage', {
  state: (): ConfigState => ({
    isDark: false,
    fullImage: false,
    homeLayout: 'classics',
    themeTransition: true,
    sidebarOpen: false,
    floatOpen: false,
    searchOpen: false,
    ...loadState(),
  }),
  actions: {
    persist() {
      const { sidebarOpen, floatOpen, searchOpen, ...rest } = this.$state;
      void sidebarOpen;
      void floatOpen;
      void searchOpen;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: rest }));
    },
    applyTheme() {
      const root = document.documentElement;
      if (this.isDark) root.classList.add('dark');
      else root.classList.remove('dark');
    },
    setDark(value: boolean) {
      this.isDark = value;
      this.applyTheme();
      this.persist();
    },
    toggleDark() {
      this.setDark(!this.isDark);
    },
    setHomeLayout(layout: ConfigState['homeLayout']) {
      this.homeLayout = layout;
      this.persist();
    },
    toggleFullImage() {
      this.fullImage = !this.fullImage;
      this.persist();
    },
  },
});
