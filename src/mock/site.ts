import type { Cate, Tag, WebConfig, Statis } from '@/types';
import samAvatar from '@/assets/image/sam.png';
import logoBlack from '@/assets/image/logo-black.png';
import logoWhite from '@/assets/image/logo-white.png';

/* -------------------- 站点配置 -------------------- */
export const webConfig: WebConfig = {
  name: 'Sam',
  title: '孙栋梁的BLOG',
  subtitle: '让每一比特都迸发火花',
  // 浅色背景用黑字版，深色背景用白字版
  logo: logoBlack,
  logoDark: logoWhite,
  avatar: samAvatar,
  role: '全栈开发者',
  location: '河南 · 中国',
  email: 'hi@bitspark.dev',
  bio: '写点代码，也写点生活。记录前端工程化、交互设计与踩过的坑。',
  footer:
    'BitSpark · 一个基于 Vue3 + Vite 构建的内容站点 · 页面内容均为静态虚拟数据，仅用于展示与学习。',
  beian: [
    {
      type: 'icp',
      label: '豫ICP备2025137014号',
      url: 'https://beian.miit.gov.cn/',
      title: '工业和信息化部政务服务平台',
    },
    {
      type: 'police',
      label: '豫公网安备41138102000380号',
      url: 'https://beian.mps.gov.cn/#/query/webSearch?code=41138102000380',
      title: '全国互联网安全管理服务平台',
    },
  ],
  powered: 'Powered by BitSpark',
  social: [
    { name: 'GitHub', url: 'https://github.com', icon: 'github' },
    { name: 'Gitee', url: 'https://gitee.com', icon: 'gitee' },
    { name: 'CSDN', url: 'https://blog.csdn.net', icon: 'csdn' },
    { name: '掘金', url: 'https://juejin.cn', icon: 'juejin' },
    { name: 'QQ', url: 'https://im.qq.com', icon: 'qq' },
    { name: '微信', url: '#', icon: 'weixin' },
  ],
};

/* -------------------- 分类 -------------------- */
export const cateList: Cate[] = [
  { id: 1, name: '前端开发', url: 'frontend', icon: 'code', description: 'Vue / React / 工程化', articleCount: 18, order: 1 },
  { id: 2, name: '后端技术', url: 'backend', icon: 'server', description: 'PHP / Node / 数据库', articleCount: 12, order: 2 },
  { id: 3, name: '算法与数据结构', url: 'algorithm', icon: 'brain', description: '刷题笔记与题解', articleCount: 9, order: 3 },
  { id: 4, name: 'UI 设计', url: 'design', icon: 'palette', description: '界面设计与交互', articleCount: 6, order: 4 },
  { id: 5, name: '生活随笔', url: 'life', icon: 'coffee', description: '记录生活中的小确幸', articleCount: 11, order: 5 },
  { id: 6, name: '运维部署', url: 'devops', icon: 'rocket', description: 'Docker / Nginx / CI', articleCount: 5, order: 6 },
  {
    id: 7,
    name: '学习笔记',
    url: 'notes',
    icon: 'book',
    description: '各类学习资料整理',
    articleCount: 7,
    order: 7,
    children: [
      { id: 71, name: '计算机网络', url: 'network', articleCount: 3, order: 1 },
      { id: 72, name: '操作系统', url: 'os', articleCount: 2, order: 2 },
      { id: 73, name: '数据库原理', url: 'db', articleCount: 2, order: 3 },
    ],
  },
];

/* -------------------- 标签 -------------------- */
export const tagList: Tag[] = [
  { id: 1, name: 'Vue3', color: '#42b883', articleCount: 14 },
  { id: 2, name: 'TypeScript', color: '#3178c6', articleCount: 12 },
  { id: 3, name: 'Vite', color: '#646cff', articleCount: 9 },
  { id: 4, name: 'React', color: '#61dafb', articleCount: 8 },
  { id: 5, name: 'TailwindCSS', color: '#38bdf8', articleCount: 7 },
  { id: 6, name: 'Node.js', color: '#68a063', articleCount: 6 },
  { id: 7, name: 'FastAPI', color: '#009688', articleCount: 5 },
  { id: 8, name: 'PHP', color: '#777bb4', articleCount: 5 },
  { id: 9, name: 'Docker', color: '#2496ed', articleCount: 4 },
  { id: 10, name: 'Nginx', color: '#009639', articleCount: 4 },
  { id: 11, name: 'MySQL', color: '#00758f', articleCount: 4 },
  { id: 12, name: '算法', color: '#f59e0b', articleCount: 6 },
  { id: 13, name: '性能优化', color: '#ef4444', articleCount: 5 },
  { id: 14, name: '源码阅读', color: '#8b5cf6', articleCount: 4 },
  { id: 15, name: 'Design', color: '#ec4899', articleCount: 3 },
  { id: 16, name: 'Sass', color: '#cf649a', articleCount: 3 },
  { id: 17, name: 'Pinia', color: '#ffd859', articleCount: 3 },
  { id: 18, name: 'Git', color: '#f05032', articleCount: 3 },
  { id: 19, name: 'UniApp', color: '#2b9939', articleCount: 2 },
  { id: 20, name: '随笔', color: '#0ea5e9', articleCount: 5 },
];

/* -------------------- 站点统计 -------------------- */
export const statis: Statis = {
  articleCount: 68,
  commentCount: 426,
  cateCount: cateList.length,
  friendCount: 24,
  tagCount: tagList.length,
  totalWords: 286400,
  runDays: 1286,
};

export const SITE_START_DATE = '2021-06-18';
