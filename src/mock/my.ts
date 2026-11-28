import { getCover } from '@/utils';
import enfjImage from '@/assets/image/ENFJ.png';
import samAvatar from '@/assets/image/sam.png';

/* ==================================================================
 * 「关于我 / 我的」页面数据
 * ================================================================== */

export const myInfoOne = {
  name: '比特君',
  avatar: samAvatar,
  bg: getCover('my-bg', 1400, 500),
  signature: '让每一比特都迸发火花',
  tags: ['前端开发', '开源爱好者', '摄影', '咖啡'],
  social: [
    { name: 'GitHub', icon: 'github', url: 'https://github.com' },
    { name: 'Gitee', icon: 'gitee', url: 'https://gitee.com' },
    { name: 'CSDN', icon: 'csdn', url: 'https://blog.csdn.net' },
    { name: '掘金', icon: 'juejin', url: 'https://juejin.cn' },
    { name: 'QQ', icon: 'qq', url: '#' },
    { name: '微信', icon: 'weixin', url: '#' },
  ],
};

export const myInfoTwo = {
  title: '关于我',
  paragraphs: [
    '你好，我是比特君，一名前端开发工程师，目前主要使用 Vue3 / React 生态进行开发。',
    '我喜欢把复杂的问题拆解成简单的模块，也喜欢把学到的东西写下来分享出去。BitSpark 就是我的一个小天地。',
    '工作之外，我喜欢摄影、爬山和看闲书。相信「长期主义」，也相信日拱一卒的力量。',
  ],
  stats: [
    { label: '代码年限', value: 6, suffix: '年' },
    { label: '开源项目', value: 12, suffix: '个' },
    { label: '原创文章', value: 68, suffix: '篇' },
    { label: '旅行足迹', value: 23, suffix: '城' },
  ],
};

/* 性格（ENFJ 五维：外向 E / 直觉 N / 情感 F / 判断 J / 自信） */
export const characterList = [
  { name: '外向', value: 78, color: '#4298b4' },
  { name: '直觉', value: 72, color: '#e4ae3a' },
  { name: '情感', value: 85, color: '#33a474' },
  { name: '判断', value: 68, color: '#88619a' },
  { name: '自信', value: 80, color: '#f25e62' },
];

export const mbti = {
  type: 'ENFJ',
  title: '主人公',
  desc: '富有魅力且鼓舞人心的领导者，善于倾听、凝聚他人，热心而不知疲倦。',
  image: enfjImage,
};

/* 目标 */
export const goalList = [
  { id: 1, title: '读完 30 本书', desc: '保持每月 2-3 本的节奏', progress: 65, color: '#e63946' },
  { id: 2, title: '开源项目破千 star', desc: '持续维护已有项目', progress: 42, color: '#33a474' },
  { id: 3, title: '跑一次半程马拉松', desc: '每周训练三次', progress: 30, color: '#e4ae3a' },
  { id: 4, title: '写 100 篇原创文章', desc: '已完成 68 篇', progress: 68, color: '#88619a' },
];

/* 技术栈图标云 */
export const technologyList = [
  { name: 'Vue', icon: 'vuejs' },
  { name: 'React', icon: 'react' },
  { name: 'TypeScript', icon: 'js' },
  { name: 'JavaScript', icon: 'js' },
  { name: 'Node.js', icon: 'node-js' },
  { name: 'Vite', icon: 'vite' },
  { name: 'Webpack', icon: 'webpack' },
  { name: 'HTML5', icon: 'html5' },
  { name: 'CSS3', icon: 'css3-alt' },
  { name: 'Sass', icon: 'sass' },
  { name: 'Tailwind', icon: 'wind' },
  { name: 'Git', icon: 'git-alt' },
  { name: 'Docker', icon: 'docker' },
  { name: 'MySQL', icon: 'database' },
  { name: 'Python', icon: 'python' },
  { name: 'Figma', icon: 'figma' },
  { name: 'Linux', icon: 'linux' },
  { name: 'Nginx', icon: 'server' },
];

/* 项目展示 */
export const projectList = {
  categories: ['全部', 'Web 应用', '开源工具', '移动端'],
  items: [
    { id: 1, name: 'BitSpark', category: 'Web 应用', desc: '现代化个人内容站点', cover: getCover('proj-1', 700, 460), tags: ['Vue3', 'Vite', 'Node'], url: '#' },
    { id: 2, name: 'BitSpark Admin', category: 'Web 应用', desc: 'BitSpark 管理后台', cover: getCover('proj-2', 700, 460), tags: ['Vue3', 'Vite', 'Element Plus'], url: '#' },
    { id: 3, name: 'Vue Masonry', category: '开源工具', desc: '轻量瀑布流组件', cover: getCover('proj-3', 700, 460), tags: ['Vue3', 'TypeScript'], url: '#' },
    { id: 4, name: 'JARVIS OS', category: '移动端', desc: '语音助手 App', cover: getCover('proj-4', 700, 460), tags: ['UniApp-X', 'FastAPI'], url: '#' },
    { id: 5, name: 'Code Snippets', category: '开源工具', desc: '代码片段管理器', cover: getCover('proj-5', 700, 460), tags: ['Electron', 'Vue3'], url: '#' },
    { id: 6, name: 'Portfolio', category: 'Web 应用', desc: '个人作品集站点', cover: getCover('proj-6', 700, 460), tags: ['Vue3', 'GSAP'], url: '#' },
  ],
};

/* 日历热力图（近一年，随机但稳定） */
export function getCalendarData() {
  const days: { date: string; count: number }[] = [];
  const today = new Date('2025-06-22');
  for (let i = 363; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    const pseudo = (Math.sin(seed) * 10000) % 1;
    const rand = Math.abs(pseudo);
    const count = rand > 0.72 ? Math.floor(rand * 8) + 1 : rand > 0.45 ? 1 : 0;
    days.push({ date: d.toISOString().slice(0, 10), count });
  }
  return days;
}

/* 地图标记（关于我） */
export const mapMarkers = [
  { name: '深圳', value: [114.057, 22.543], desc: '目前在深圳工作生活' },
  { name: '杭州', value: [120.155, 30.248], desc: '大学所在的城市' },
  { name: '成都', value: [104.066, 30.572], desc: '去过很多次的城市' },
  { name: '大理', value: [100.267, 25.606], desc: '最想再去一次的地方' },
];
