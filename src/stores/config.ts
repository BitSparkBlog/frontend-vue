import { defineStore } from 'pinia';

interface ConfigState {
  isDark: boolean;
  /** 首页轮播是否全屏 */
  fullImage: boolean;
  /** 首页文章布局：classics | card | waterfall */
  homeLayout: 'classics' | 'card' | 'waterfall';
  /** 主题切换过渡动画是否开启 */
  themeTransition: boolean;
  /** 首页文章数（桌面，后台显示设置） */
  pageSize: number;
  /** 首页文章数（移动端，后台显示设置） */
  mobilePageSize: number;
  /** 列表分页每页条数（分类页 / 标签页 / 后台列表） */
  listPageSize: number;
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
    pageSize: 5,
    mobilePageSize: 5,
    listPageSize: 8,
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
    /** 以服务端「显示设置」为准同步站点级配置（深色 / 过渡 / 全屏 / 分页）。 */
    applyServerDefaults(settings: {
      dark?: boolean;
      transition?: boolean;
      fullImage?: boolean;
      pageSize?: number;
      mobilePageSize?: number;
      listPageSize?: number;
    }) {
      const local = loadState();
      // 深色属于个人偏好：本地显式切换过就尊重本地，否则用站点默认值
      if (settings.dark !== undefined && local.isDark === undefined) this.isDark = settings.dark;
      // 过渡 / 全屏 / 分页是站点配置：始终以服务端为准，避免本地残留旧值把动画锁死
      if (settings.transition !== undefined) this.themeTransition = settings.transition;
      if (settings.fullImage !== undefined) this.fullImage = settings.fullImage;
      if (settings.pageSize !== undefined) this.pageSize = settings.pageSize;
      if (settings.mobilePageSize !== undefined) this.mobilePageSize = settings.mobilePageSize;
      if (settings.listPageSize !== undefined) this.listPageSize = settings.listPageSize;
      this.applyTheme();
    },
    /** 后台「显示设置」保存后同步：站点默认值立即生效并持久化 */
    applySiteSettings(settings: {
      dark?: boolean;
      themeTransition?: boolean;
      fullImage?: boolean;
      pageSize?: number;
      mobilePageSize?: number;
      listPageSize?: number;
    }) {
      if (settings.dark !== undefined) {
        this.isDark = settings.dark;
        this.applyTheme();
      }
      if (settings.themeTransition !== undefined) this.themeTransition = settings.themeTransition;
      if (settings.fullImage !== undefined) this.fullImage = settings.fullImage;
      if (settings.pageSize !== undefined) this.pageSize = settings.pageSize;
      if (settings.mobilePageSize !== undefined) this.mobilePageSize = settings.mobilePageSize;
      if (settings.listPageSize !== undefined) this.listPageSize = settings.listPageSize;
      this.persist();
    },
  },
});
