import { createRouter, createWebHistory, START_LOCATION, type RouteRecordRaw } from 'vue-router';
import { usePageLoader } from '@/composables/usePageLoader';
import { useAdminAuth } from '@/composables/useAdminAuth';
import { applyDocumentTitle } from '@/stores/siteState';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
    meta: { title: '首页' },
  },
  {
    path: '/article/:id',
    name: 'article',
    component: () => import('@/views/ArticleView.vue'),
    meta: { title: '文章详情' },
  },
  {
    path: '/cate/:id',
    name: 'cate',
    component: () => import('@/views/CateView.vue'),
    meta: { title: '分类' },
  },
  {
    path: '/tags',
    name: 'tags',
    component: () => import('@/views/TagsView.vue'),
    meta: { title: '标签' },
  },
  {
    path: '/tag/:id',
    name: 'tag',
    component: () => import('@/views/TagView.vue'),
    meta: { title: '标签详情' },
  },
  {
    path: '/data',
    name: 'data',
    component: () => import('@/views/DataView.vue'),
    meta: { title: '数据统计' },
  },
  {
    path: '/album',
    name: 'album',
    component: () => import('@/views/AlbumView.vue'),
    meta: { title: '相册' },
  },
  {
    path: '/wall',
    name: 'wall',
    component: () => import('@/views/WallView.vue'),
    meta: { title: '留言墙' },
  },
  {
    path: '/record',
    name: 'record',
    component: () => import('@/views/RecordView.vue'),
    meta: { title: '闪念' },
  },
  {
    path: '/friend',
    name: 'friend',
    component: () => import('@/views/FriendView.vue'),
    meta: { title: '友链' },
  },
  {
    path: '/sponsors',
    name: 'sponsors',
    component: () => import('@/views/SponsorsView.vue'),
    meta: { title: '赞助' },
  },
  {
    path: '/footprint',
    name: 'footprint',
    component: () => import('@/views/FootprintView.vue'),
    meta: { title: '足迹' },
  },
  {
    path: '/milestone',
    name: 'milestone',
    component: () => import('@/views/MilestoneView.vue'),
    meta: { title: '里程碑' },
  },
  {
    path: '/fishpond',
    name: 'fishpond',
    component: () => import('@/views/FishpondView.vue'),
    meta: { title: '鱼塘' },
  },
  {
    path: '/echoes',
    name: 'echoes',
    component: () => import('@/views/EchoesView.vue'),
    meta: { title: '回声' },
  },
  {
    path: '/resume',
    name: 'resume',
    component: () => import('@/views/ResumeView.vue'),
    meta: { title: '简历' },
  },
  {
    path: '/equipment',
    name: 'equipment',
    component: () => import('@/views/EquipmentView.vue'),
    meta: { title: '装备' },
  },
  {
    path: '/my',
    name: 'my',
    component: () => import('@/views/MyView.vue'),
    meta: { title: '关于我' },
  },
  /* ---------------- superadmin 独立后台 ---------------- */
  {
    path: '/superadmin/login',
    name: 'superadmin-login',
    component: () => import('@/views/superadmin/LoginView.vue'),
    meta: { title: '管理登录', standalone: true },
  },
  {
    path: '/superadmin',
    component: () => import('@/views/superadmin/SuperadminLayout.vue'),
    meta: { title: '管理控制台', standalone: true, requiresAuth: true },
    children: [
      {
        path: '',
        name: 'superadmin-dashboard',
        component: () => import('@/views/superadmin/DashboardView.vue'),
        meta: { title: '控制台' },
      },
      {
        path: 'articles',
        name: 'superadmin-articles',
        component: () => import('@/views/superadmin/ArticlesView.vue'),
        meta: { title: '文章管理' },
      },
      {
        path: 'articles/new',
        name: 'superadmin-article-new',
        component: () => import('@/views/superadmin/ArticleEditorView.vue'),
        meta: { title: '新建文章' },
      },
      {
        path: 'articles/:id/edit',
        name: 'superadmin-article-edit',
        component: () => import('@/views/superadmin/ArticleEditorView.vue'),
        meta: { title: '编辑文章' },
      },
      {
        path: 'ai-write',
        name: 'superadmin-ai-write',
        component: () => import('@/views/superadmin/AiWriteView.vue'),
        meta: { title: 'AI 撰写' },
      },
      {
        path: 'categories',
        name: 'superadmin-categories',
        component: () => import('@/views/superadmin/CategoriesView.vue'),
        meta: { title: '分类管理' },
      },
      {
        path: 'tags',
        name: 'superadmin-tags',
        component: () => import('@/views/superadmin/TagsView.vue'),
        meta: { title: '标签管理' },
      },
      {
        path: 'records',
        name: 'superadmin-records',
        component: () => import('@/views/superadmin/RecordsView.vue'),
        meta: { title: '闪念管理' },
      },
      {
        path: 'wall',
        name: 'superadmin-wall',
        component: () => import('@/views/superadmin/WallsView.vue'),
        meta: { title: '留言墙管理' },
      },
      {
        path: 'fishpond',
        name: 'superadmin-fishpond',
        component: () => import('@/views/superadmin/FishpondView.vue'),
        meta: { title: '鱼塘管理' },
      },
      {
        path: 'echoes',
        name: 'superadmin-echoes',
        component: () => import('@/views/superadmin/EchoesView.vue'),
        meta: { title: '回声管理' },
      },
      {
        path: 'footprints',
        name: 'superadmin-footprints',
        component: () => import('@/views/superadmin/FootprintsView.vue'),
        meta: { title: '足迹管理' },
      },
      {
        path: 'milestones',
        name: 'superadmin-milestones',
        component: () => import('@/views/superadmin/MilestonesView.vue'),
        meta: { title: '里程碑管理' },
      },
      {
        path: 'equipments',
        name: 'superadmin-equipments',
        component: () => import('@/views/superadmin/EquipmentsView.vue'),
        meta: { title: '装备管理' },
      },
      {
        path: 'comments',
        name: 'superadmin-comments',
        component: () => import('@/views/superadmin/CommentsView.vue'),
        meta: { title: '评论管理' },
      },
      {
        path: 'messages',
        name: 'superadmin-messages',
        component: () => import('@/views/superadmin/MessagesView.vue'),
        meta: { title: '留言管理' },
      },
      {
        path: 'visitors',
        name: 'superadmin-visitors',
        component: () => import('@/views/superadmin/VisitorsView.vue'),
        meta: { title: '访客列表' },
      },
      {
        path: 'payment-orders',
        name: 'superadmin-payment-orders',
        component: () => import('@/views/superadmin/PaymentOrdersView.vue'),
        meta: { title: '支付订单' },
      },
      {
        path: 'payment-settings',
        name: 'superadmin-payment-settings',
        component: () => import('@/views/superadmin/PaymentSettingsView.vue'),
        meta: { title: '支付配置' },
      },
      {
        path: 'albums',
        name: 'superadmin-albums',
        component: () => import('@/views/superadmin/AlbumsView.vue'),
        meta: { title: '相册管理' },
      },
      {
        path: 'slides',
        name: 'superadmin-slides',
        component: () => import('@/views/superadmin/SlidesView.vue'),
        meta: { title: '轮播图管理' },
      },
      {
        path: 'guest-avatars',
        name: 'superadmin-guest-avatars',
        component: () => import('@/views/superadmin/GuestAvatarsView.vue'),
        meta: { title: '随机头像库' },
      },
      {
        path: 'sponsors',
        name: 'superadmin-sponsors',
        component: () => import('@/views/superadmin/SponsorsView.vue'),
        meta: { title: '赞助管理' },
      },
      {
        path: 'links',
        name: 'superadmin-links',
        component: () => import('@/views/superadmin/LinksView.vue'),
        meta: { title: '友链管理' },
      },
      {
        path: 'profile',
        name: 'superadmin-profile',
        component: () => import('@/views/superadmin/ProfileView.vue'),
        meta: { title: '关于我管理' },
      },
      {
        path: 'resume',
        name: 'superadmin-resume',
        component: () => import('@/views/superadmin/ResumeView.vue'),
        meta: { title: '简历管理' },
      },
      {
        path: 'accounts',
        name: 'superadmin-accounts',
        component: () => import('@/views/superadmin/AccountsView.vue'),
        meta: { title: '账号管理' },
      },
      {
        path: 'settings',
        name: 'superadmin-settings',
        component: () => import('@/views/superadmin/SettingsView.vue'),
        meta: { title: '系统设置' },
      },
      {
        path: 'baidu',
        name: 'superadmin-baidu',
        component: () => import('@/views/superadmin/BaiduView.vue'),
        meta: { title: '百度站长' },
      },
      {
        path: 'indexnow',
        name: 'superadmin-indexnow',
        component: () => import('@/views/superadmin/IndexNowView.vue'),
        meta: { title: 'IndexNow' },
      },
      {
        path: 'sitemap',
        name: 'superadmin-sitemap',
        component: () => import('@/views/superadmin/SitemapView.vue'),
        meta: { title: '网站地图' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { title: '页面不存在' },
  },
];

/** 刷新前记下滚动位置：浏览器原生恢复发生在 Vue 渲染之前，长页面会被截断到很浅的位置 */
const SCROLL_KEY = 'bitspark:scroll-y';

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(_to, from, savedPosition) {
    // 刷新 / 首次进入属于初始导航：此时页面刚挂载、内容高度才稳定，
    // 用刚才记下的位置恢复，而不是让 vue-router 把页面拉回顶部。
    if (from === START_LOCATION) {
      const y = sessionStorage.getItem(SCROLL_KEY);
      sessionStorage.removeItem(SCROLL_KEY);
      if (!y) return false;
      const top = Number(y);
      // 等两帧让图片/字体布局稳定，instant 覆盖全局 smooth，避免看到「滑上去」
      return new Promise((resolve) => {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => resolve({ top, left: 0, behavior: 'instant' }))
        );
      });
    }
    if (savedPosition) return savedPosition;
    // instant 覆盖全局 html{scroll-behavior:smooth}，避免切页时看到「滑上去」的动画
    return { top: 0, left: 0, behavior: 'instant' };
  },
});

// vue-router 在 createRouter 时强制关掉了浏览器原生滚动恢复，这里恢复它
if ('scrollRestoration' in history) history.scrollRestoration = 'auto';

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
  });
}

/* 路由切换：全屏加载页。首次导航交给 App.vue 的首屏动画，这里只处理后续跳转 */
const loader = usePageLoader();
router.beforeEach((to, from) => {
  // superadmin 鉴权：未登录访问后台统一跳转到登录页
  const needsAuth = to.matched.some((r) => r.meta.requiresAuth);
  const { loggedIn } = useAdminAuth();
  if (needsAuth && !loggedIn.value) {
    return { name: 'superadmin-login', query: { redirect: to.fullPath } };
  }
  if (to.name === 'superadmin-login' && loggedIn.value) {
    return { name: 'superadmin-dashboard' };
  }
  if (from === START_LOCATION) return;
  loader.start('routing…');
});
/* 路由切换不再立即关闭加载页：由页面组件挂载时触发 settle，等该页请求全部返回 */
router.onError(() => loader.done('failed.'));

router.afterEach((to) => {
  applyDocumentTitle(to);
});

export default router;
