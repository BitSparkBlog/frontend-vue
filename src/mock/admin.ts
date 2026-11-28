/**
 * 后台管理 mock 数据
 * 仅用于 superadmin 前端开发，不接入任何接口。
 */

export type PublishStatus = 'published' | 'draft' | 'review';
export type AuditStatus = 'approved' | 'pending' | 'spam';

export interface AdminArticle {
  id: number;
  title: string;
  category: string;
  tags: string[];
  author: string;
  status: PublishStatus;
  views: number;
  likes: number;
  comments: number;
  date: string;
  top: boolean;
}

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  desc: string;
  count: number;
  status: 'active' | 'hidden';
}

export interface AdminTag {
  id: number;
  name: string;
  slug: string;
  count: number;
  heat: number;
}

export interface AdminComment {
  id: number;
  author: string;
  article: string;
  content: string;
  date: string;
  status: AuditStatus;
  ip: string;
}

export interface AdminMessage {
  id: number;
  name: string;
  content: string;
  date: string;
  status: AuditStatus;
}

export interface AdminAlbum {
  id: number;
  name: string;
  desc: string;
  cover: string;
  photos: number;
  date: string;
  status: 'active' | 'hidden';
}

export interface AdminLink {
  id: number;
  name: string;
  url: string;
  desc: string;
  status: AuditStatus;
  date: string;
}

export interface AdminActivity {
  id: number;
  type: 'article' | 'comment' | 'message' | 'link' | 'system';
  action: string;
  target: string;
  time: string;
}

export interface AdminSettingGroup {
  key: string;
  label: string;
  en: string;
  items: {
    key: string;
    label: string;
    type: 'text' | 'textarea' | 'switch' | 'number';
    value: string | boolean | number;
    hint?: string;
  }[];
}

/** 概览指标 */
export const adminStats = [
  { key: 'articles', label: '文章总数', value: 128, delta: '+6', unit: '篇', icon: 'ri-file-list-3-line' },
  { key: 'comments', label: '评论总数', value: 342, delta: '+23', unit: '条', icon: 'ri-chat-3-line' },
  { key: 'views', label: '本月访问', value: 68420, delta: '+12.4%', unit: '', icon: 'ri-eye-line' },
  { key: 'messages', label: '留言总数', value: 89, delta: '+8', unit: '条', icon: 'ri-message-3-line' },
];

/** 文章流量趋势（近 12 个月） */
export const trafficTrend = [
  { month: '01', views: 3120, visits: 1860 },
  { month: '02', views: 4280, visits: 2340 },
  { month: '03', views: 3860, visits: 2105 },
  { month: '04', views: 5240, visits: 2980 },
  { month: '05', views: 6120, visits: 3410 },
  { month: '06', views: 5680, visits: 3280 },
  { month: '07', views: 7340, visits: 4120 },
  { month: '08', views: 6820, visits: 3890 },
  { month: '09', views: 8460, visits: 4710 },
  { month: '10', views: 9120, visits: 5240 },
  { month: '11', views: 10480, visits: 6120 },
  { month: '12', views: 68420, visits: 38420 },
];

/** 分类分布 */
export const categoryDistribution = [
  { name: '前端开发', value: 42 },
  { name: '后端架构', value: 28 },
  { name: '工具链', value: 19 },
  { name: '随笔', value: 16 },
  { name: '算法', value: 13 },
  { name: '其他', value: 10 },
];

export const adminArticles: AdminArticle[] = [
  { id: 1, title: 'Vue 3 组合式 API 的工程化实践', category: '前端开发', tags: ['Vue3', '工程化'], author: 'Sam', status: 'published', views: 2847, likes: 186, comments: 24, date: '2026-11-28', top: true },
  { id: 2, title: '从零搭建 HUD 硬工业风设计系统', category: '前端开发', tags: ['UI', '设计系统'], author: 'Sam', status: 'published', views: 1962, likes: 142, comments: 18, date: '2026-11-26', top: true },
  { id: 3, title: 'FastAPI 依赖注入深度解析', category: '后端架构', tags: ['Python', 'FastAPI'], author: 'Sam', status: 'published', views: 1745, likes: 98, comments: 12, date: '2026-11-24', top: false },
  { id: 4, title: 'Tailwind CSS v4 迁移踩坑记录', category: '工具链', tags: ['Tailwind', 'CSS'], author: 'Sam', status: 'published', views: 1532, likes: 87, comments: 9, date: '2026-11-21', top: false },
  { id: 5, title: 'ECharts 地图可视化的合规实践', category: '前端开发', tags: ['ECharts', '可视化'], author: 'Sam', status: 'review', views: 0, likes: 0, comments: 0, date: '2026-11-20', top: false },
  { id: 6, title: 'Pinia 状态管理的五种设计模式', category: '前端开发', tags: ['Pinia', 'Vue3'], author: 'Sam', status: 'published', views: 1386, likes: 76, comments: 7, date: '2026-11-18', top: false },
  { id: 7, title: '写给未来的自己：关于长期主义', category: '随笔', tags: ['思考'], author: 'Sam', status: 'published', views: 1204, likes: 91, comments: 15, date: '2026-11-15', top: false },
  { id: 8, title: '动态规划入门：从背包问题说起', category: '算法', tags: ['DP', '算法'], author: 'Sam', status: 'draft', views: 0, likes: 0, comments: 0, date: '2026-11-12', top: false },
  { id: 9, title: 'Vite 6 构建优化实战', category: '工具链', tags: ['Vite', '性能'], author: 'Sam', status: 'published', views: 1128, likes: 64, comments: 5, date: '2026-11-10', top: false },
  { id: 10, title: 'MySQL 索引设计与慢查询治理', category: '后端架构', tags: ['MySQL', '数据库'], author: 'Sam', status: 'published', views: 986, likes: 52, comments: 4, date: '2026-11-06', top: false },
  { id: 11, title: 'uni-app 跨端开发避坑指南', category: '前端开发', tags: ['uni-app', '移动端'], author: 'Sam', status: 'review', views: 0, likes: 0, comments: 0, date: '2026-11-03', top: false },
  { id: 12, title: 'Design Token 的落地与维护', category: '前端开发', tags: ['设计系统'], author: 'Sam', status: 'draft', views: 0, likes: 0, comments: 0, date: '2026-10-30', top: false },
];

export const adminCategories: AdminCategory[] = [
  { id: 1, name: '前端开发', slug: 'frontend', desc: '框架、工程化与浏览器技术', count: 42, status: 'active' },
  { id: 2, name: '后端架构', slug: 'backend', desc: '服务端、数据库与系统设计', count: 28, status: 'active' },
  { id: 3, name: '工具链', slug: 'toolchain', desc: '构建工具、编辑器与效率实践', count: 19, status: 'active' },
  { id: 4, name: '随笔', slug: 'essay', desc: '思考、记录与生活片段', count: 16, status: 'active' },
  { id: 5, name: '算法', slug: 'algorithm', desc: '数据结构与算法笔记', count: 13, status: 'active' },
  { id: 6, name: '其他', slug: 'misc', desc: '暂未归类的内容', count: 10, status: 'hidden' },
];

export const adminTags: AdminTag[] = [
  { id: 1, name: 'Vue3', slug: 'vue3', count: 26, heat: 92 },
  { id: 2, name: '设计系统', slug: 'design-system', count: 18, heat: 84 },
  { id: 3, name: 'Python', slug: 'python', count: 16, heat: 78 },
  { id: 4, name: '工程化', slug: 'engineering', count: 14, heat: 71 },
  { id: 5, name: 'CSS', slug: 'css', count: 13, heat: 68 },
  { id: 6, name: 'FastAPI', slug: 'fastapi', count: 11, heat: 62 },
  { id: 7, name: 'ECharts', slug: 'echarts', count: 9, heat: 55 },
  { id: 8, name: '算法', slug: 'algorithm', count: 8, heat: 48 },
  { id: 9, name: 'Vite', slug: 'vite', count: 7, heat: 43 },
  { id: 10, name: '思考', slug: 'thinking', count: 6, heat: 36 },
];

export const adminComments: AdminComment[] = [
  { id: 1, author: '访客_7f2a', article: 'Vue 3 组合式 API 的工程化实践', content: '讲得很清楚，尤其是 composable 的拆分粒度，受益匪浅。', date: '2026-11-28 14:32', status: 'approved', ip: '112.53.*.*' },
  { id: 2, author: 'Kevin', article: '从零搭建 HUD 硬工业风设计系统', content: '这个风格太酷了，能分享下四角角标的实现吗？', date: '2026-11-28 11:08', status: 'pending', ip: '116.397.*.*' },
  { id: 3, author: '匿名访客', article: 'Tailwind CSS v4 迁移踩坑记录', content: '买课联系我，加微信 xxx', date: '2026-11-27 22:15', status: 'spam', ip: '45.113.*.*' },
  { id: 4, author: '小雨', article: 'FastAPI 依赖注入深度解析', content: '依赖注入这块终于看懂了，感谢！', date: '2026-11-27 09:41', status: 'approved', ip: '120.155.*.*' },
  { id: 5, author: '后端小王', article: 'MySQL 索引设计与慢查询治理', content: '最左前缀原则讲得很透彻。', date: '2026-11-26 18:22', status: 'approved', ip: '106.579.*.*' },
  { id: 6, author: '访客_3b91', article: '从零搭建 HUD 硬工业风设计系统', content: '求一下这个字体是什么？', date: '2026-11-26 15:03', status: 'pending', ip: '118.067.*.*' },
  { id: 7, author: 'Zoe', article: '写给未来的自己：关于长期主义', content: '很共鸣，慢就是快。', date: '2026-11-25 20:17', status: 'approved', ip: '121.49.*.*' },
  { id: 8, author: '推广小助手', article: 'Pinia 状态管理的五种设计模式', content: '点击链接领取福利', date: '2026-11-25 08:56', status: 'spam', ip: '91.117.*.*' },
  { id: 9, author: '阿杰', article: 'Vite 6 构建优化实战', content: '实测有效，构建时间少了三分之一。', date: '2026-11-24 16:34', status: 'approved', ip: '112.53.*.*' },
  { id: 10, author: '访客_9c04', article: 'ECharts 地图可视化的合规实践', content: '合规这块确实容易忽略。', date: '2026-11-23 13:20', status: 'approved', ip: '120.383.*.*' },
  { id: 11, author: 'Leo', article: '动态规划入门：从背包问题说起', content: '希望能出一篇树形 DP。', date: '2026-11-22 10:02', status: 'pending', ip: '116.397.*.*' },
  { id: 12, author: '小陈', article: 'uni-app 跨端开发避坑指南', content: '正好在做相关项目，帮大忙了。', date: '2026-11-21 17:48', status: 'approved', ip: '100.267.*.*' },
];

export const adminMessages: AdminMessage[] = [
  { id: 1, name: '访客_7f2a', content: '路过留个脚印，博客很棒！', date: '2026-11-28 15:20', status: 'approved' },
  { id: 2, name: 'Kevin', content: '从鱼塘过来的，设计风格很喜欢。', date: '2026-11-28 12:44', status: 'approved' },
  { id: 3, name: '匿名', content: '广告合作请加我', date: '2026-11-27 23:11', status: 'spam' },
  { id: 4, name: '小雨', content: '感谢分享，收藏了。', date: '2026-11-27 19:36', status: 'approved' },
  { id: 5, name: '后端小王', content: '友链已加上，麻烦也看下我的。', date: '2026-11-26 16:08', status: 'pending' },
  { id: 6, name: 'Zoe', content: '每次来都有新东西，加油！', date: '2026-11-25 21:02', status: 'approved' },
  { id: 7, name: '阿杰', content: '这个留言墙的交互挺有意思。', date: '2026-11-24 14:55', status: 'approved' },
  { id: 8, name: '访客_3b91', content: '请问站长的装备清单在哪里看？', date: '2026-11-23 09:33', status: 'pending' },
  { id: 9, name: 'Leo', content: '足迹地图的飞线很酷。', date: '2026-11-22 18:20', status: 'approved' },
  { id: 10, name: '小陈', content: '留个名，以后常来。', date: '2026-11-21 11:07', status: 'approved' },
  { id: 11, name: '推广', content: '专业刷量，联系我', date: '2026-11-20 20:41', status: 'spam' },
  { id: 12, name: '匿名访客', content: 'HUD 风格第一次见，很惊艳。', date: '2026-11-19 15:12', status: 'approved' },
];

export const adminAlbums: AdminAlbum[] = [
  { id: 1, name: '城市漫游', desc: '上海街头的光影记录', cover: '', photos: 24, date: '2026-11-26', status: 'active' },
  { id: 2, name: '山野之间', desc: '川西自驾沿途风光', cover: '', photos: 36, date: '2026-11-20', status: 'active' },
  { id: 3, name: '器物志', desc: '桌面装备与日常物件', cover: '', photos: 18, date: '2026-11-14', status: 'active' },
  { id: 4, name: '深夜食堂', desc: '一个人也要好好吃饭', cover: '', photos: 12, date: '2026-11-08', status: 'active' },
  { id: 5, name: '雪落南阳', desc: '冬天的第一场雪', cover: '', photos: 9, date: '2026-10-30', status: 'hidden' },
  { id: 6, name: '海边日记', desc: '青岛三日行', cover: '', photos: 28, date: '2026-10-22', status: 'active' },
  { id: 7, name: '旧书店', desc: '城市里的小众书店', cover: '', photos: 15, date: '2026-10-16', status: 'active' },
  { id: 8, name: '未完成', desc: '待整理的照片', cover: '', photos: 4, date: '2026-10-10', status: 'hidden' },
];

export const adminLinks: AdminLink[] = [
  { id: 1, name: '刘玉洋的博客', url: 'https://liuyuyang.net', desc: 'ThriveX 作者的技术博客', status: 'approved', date: '2026-11-18' },
  { id: 2, name: '前端小站', url: 'https://example.com/frontend', desc: '前端技术分享与资源收集', status: 'approved', date: '2026-11-12' },
  { id: 3, name: '后端手记', url: 'https://example.com/backend', desc: '服务端架构实践笔记', status: 'pending', date: '2026-11-28' },
  { id: 4, name: 'Design Notes', url: 'https://example.com/design', desc: '设计系统与交互思考', status: 'approved', date: '2026-11-06' },
  { id: 5, name: '开源工具箱', url: 'https://example.com/tools', desc: '效率工具推荐', status: 'approved', date: '2026-10-30' },
  { id: 6, name: '算法每日一题', url: 'https://example.com/algorithm', desc: 'leetcode 刷题记录', status: 'pending', date: '2026-11-27' },
  { id: 7, name: '摄影笔记', url: 'https://example.com/photo', desc: '街头摄影与后期', status: 'approved', date: '2026-10-22' },
  { id: 8, name: '-promotion-', url: 'https://spam.example.com', desc: '然后点击领取红包', status: 'spam', date: '2026-11-26' },
  { id: 9, name: 'Python 学习', url: 'https://example.com/python', desc: '从入门到实践', status: 'approved', date: '2026-10-18' },
  { id: 10, name: '独立开发者', url: 'https://example.com/indie', desc: '一个人的产品之路', status: 'approved', date: '2026-10-12' },
  { id: 11, name: '设计灵感', url: 'https://example.com/inspiration', desc: '每日收集的好设计', status: 'pending', date: '2026-11-25' },
  { id: 12, name: '读写笔记', url: 'https://example.com/reading', desc: '读书与写作', status: 'approved', date: '2026-10-05' },
];

export const adminActivities: AdminActivity[] = [
  { id: 1, type: 'article', action: '发布文章', target: 'Vue 3 组合式 API 的工程化实践', time: '12 分钟前' },
  { id: 2, type: 'comment', action: '新评论待审核', target: 'Kevin · 从零搭建 HUD 硬工业风设计系统', time: '38 分钟前' },
  { id: 3, type: 'message', action: '新留言', target: '访客_7f2a · 路过留个脚印', time: '1 小时前' },
  { id: 4, type: 'article', action: '更新文章', target: '从零搭建 HUD 硬工业风设计系统', time: '3 小时前' },
  { id: 5, type: 'link', action: '友链申请', target: '后端手记', time: '5 小时前' },
  { id: 6, type: 'comment', action: '标记垃圾评论', target: '匿名访客 · Tailwind CSS v4 迁移踩坑记录', time: '昨天 22:15' },
  { id: 7, type: 'system', action: '主题配置更新', target: '站点主题色 #e63946', time: '昨天 18:04' },
  { id: 8, type: 'article', action: '创建草稿', target: 'Design Token 的落地与维护', time: '2 天前' },
];

export const adminSettings: AdminSettingGroup[] = [
  {
    key: 'basic',
    label: '基础配置',
    en: 'BASIC',
    items: [
      { key: 'siteName', label: '站点名称', type: 'text', value: 'BitSpark' },
      { key: 'siteDesc', label: '站点描述', type: 'text', value: '让每一比特都迸发火花' },
      { key: 'author', label: '作者', type: 'text', value: 'Sam' },
      { key: 'icp', label: 'ICP 备案号', type: 'text', value: '豫ICP备XXXXXXXX号' },
    ],
  },
  {
    key: 'display',
    label: '显示设置',
    en: 'DISPLAY',
    items: [
      { key: 'dark', label: '默认深色主题', type: 'switch', value: false },
      { key: 'themeTransition', label: '主题切换过渡', type: 'switch', value: true },
      { key: 'fullImage', label: '首页轮播全屏', type: 'switch', value: false },
      { key: 'pageSize', label: '每页文章数', type: 'number', value: 5 },
    ],
  },
  {
    key: 'interaction',
    label: '互动设置',
    en: 'INTERACTION',
    items: [
      { key: 'commentReview', label: '评论先审后发', type: 'switch', value: true },
      { key: 'messageReview', label: '留言先审后发', type: 'switch', value: false },
      { key: 'linkReview', label: '友链先审后发', type: 'switch', value: true },
      { key: 'antiSpam', label: '垃圾内容过滤', type: 'switch', value: true },
    ],
  },
  {
    key: 'footer',
    label: '页脚信息',
    en: 'FOOTER',
    items: [
      { key: 'copyright', label: '版权信息', type: 'text', value: '© 2026 BitSpark · Sam' },
      { key: 'github', label: 'GitHub', type: 'text', value: 'https://github.com/' },
      { key: 'friendNotice', label: '友链申请须知', type: 'textarea', value: '请在申请中说明站点名称、地址与简介，禁止商业推广。', hint: '展示在友链页申请弹窗中' },
    ],
  },
];
