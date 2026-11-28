import type { Comment, Album, Wall, RecordItem, Web, Footprint, Milestone, Equipment, Rss, Echo, SponsorTier, SponsorRecord, BrandPartner } from '@/types';
import { getCover } from '@/utils';

/* ==================================================================
 * 评论
 * ================================================================== */
const nicknames = ['林深见鹿', '一只前端猫', 'CodeRunner', '晚风', '半糖不加冰', '夜行者', '云端漫步', '小满', 'Echo', 'Sonder', '拾光者', '青柠'];
const comments = [
  '写得太清楚了，收藏慢慢看！',
  '正好在做类似的东西，感谢分享～',
  '这块我之前踩过坑，确实是这样。',
  '图挂了？？可以重新上传一下吗',
  '学到了，谢谢博主。',
  '期待后续的进阶篇。',
  '代码可以直接跑吗，我这边报了个小错。',
  '讲得比官方文档还明白。',
  '有个疑问：并发场景下会不会有问题？',
  '已 star，持续关注。',
  '第一段就把我困惑点说清楚了，牛。',
  '过来复习一遍，又get到新东西。',
];

export const commentList: Comment[] = Array.from({ length: 12 }, (_, i) => {
  const id = i + 1;
  const daysAgo = i * 3 + 1;
  const d = new Date('2025-06-18T09:00:00');
  d.setDate(d.getDate() - daysAgo);
  const hasChildren = i % 3 === 0;
  return {
    id,
    content: comments[i % comments.length],
    createTime: d.toISOString().slice(0, 19).replace('T', ' '),
    nickname: nicknames[i % nicknames.length],
    avatar: getCover(`avatar-c-${id}`, 80, 80),
    email: `user${id}@example.com`,
    site: 'https://example.com',
    address: ['广东 深圳', '浙江 杭州', '北京 海淀', '四川 成都'][i % 4],
    browser: ['Chrome 126', 'Edge 125', 'Safari 17', 'Firefox 127'][i % 4],
    system: ['Windows 11', 'macOS 15', 'Ubuntu 24.04', 'iOS 18'][i % 4],
    likeCount: (id * 7) % 30,
    children: hasChildren
      ? [
          {
            id: id * 100 + 1,
            content: '同问，蹲一个答案。',
            createTime: d.toISOString().slice(0, 19).replace('T', ' '),
            nickname: nicknames[(i + 3) % nicknames.length],
            avatar: getCover(`avatar-c-${id}-1`, 80, 80),
            parentId: id,
          },
          {
            id: id * 100 + 2,
            content: '楼上正解，我刚试了没问题。',
            createTime: d.toISOString().slice(0, 19).replace('T', ' '),
            nickname: nicknames[(i + 5) % nicknames.length],
            avatar: getCover(`avatar-c-${id}-2`, 80, 80),
            parentId: id,
          },
        ]
      : [],
  } as Comment;
});

/* ==================================================================
 * 相册
 * ================================================================== */
export const albumList: Album[] = [
  { id: 1, name: '山川湖海', description: '走过的山与水', cover: getCover('album-1', 800, 600), createTime: '2025-05-12', photoCount: 9 },
  { id: 2, name: '城市夜景', description: '灯火里的城市', cover: getCover('album-2', 800, 600), createTime: '2025-04-08', photoCount: 12 },
  { id: 3, name: '日常碎片', description: '生活里的随手拍', cover: getCover('album-3', 800, 600), createTime: '2025-03-21', photoCount: 16 },
  { id: 4, name: '美食日记', description: '一个人也要好好吃饭', cover: getCover('album-4', 800, 600), createTime: '2025-02-14', photoCount: 8 },
  { id: 5, name: '书与咖啡', description: '安静的午后', cover: getCover('album-5', 800, 600), createTime: '2025-01-30', photoCount: 6 },
  { id: 6, name: '沿途风景', description: '旅行途中', cover: getCover('album-6', 800, 600), createTime: '2024-12-19', photoCount: 20 },
];

/** 相册内照片（按相册 id 动态生成） */
export function getPhotos(albumId: number) {
  const album = albumList.find((a) => a.id === albumId);
  const count = album?.photoCount ?? 9;
  return Array.from({ length: count }, (_, i) => {
    const ratios = [
      [800, 600],
      [600, 800],
      [800, 800],
      [900, 600],
      [600, 900],
    ];
    const [w, h] = ratios[i % ratios.length];
    return {
      id: i + 1,
      url: getCover(`photo-${albumId}-${i}`, w, h),
      title: `${album?.name ?? '相册'} · ${i + 1}`,
      width: w,
      height: h,
    };
  });
}

/* ==================================================================
 * 留言墙
 * ================================================================== */
const wallContents = [
  '第一次来，博客做得很漂亮，收藏了～',
  '路过留个脚印，欢迎回访！',
  '博主的文章质量很高，学到了很多。',
  '祝站点越办越好 🎉',
  'UI 设计好好看，是用的什么主题呀？',
  '交换友链吗？我的站是 xxx.com',
  '想起一句诗：人间忽晚，山河已秋。',
  '加油！坚持写作不容易。',
  '这个留言墙的效果好有意思。',
  '打卡签到 ✅',
  '找了很久终于找到这里了。',
  '希望常更新呀～',
  '页面加载速度很快，赞。',
  '从掘金过来的，关注了。',
  '祝一切顺遂。',
];

export const wallList: Wall[] = Array.from({ length: 18 }, (_, i) => {
  const d = new Date('2025-06-19T12:00:00');
  d.setDate(d.getDate() - i * 4 - 1);
  return {
    id: i + 1,
    content: wallContents[i % wallContents.length],
    name: nicknames[(i + 2) % nicknames.length],
    avatar: getCover(`wall-avatar-${i}`, 100, 100),
    color: i % 5,
    createTime: d.toISOString().slice(0, 19).replace('T', ' '),
    address: ['四川 成都', '江苏 南京', '湖北 武汉', '陕西 西安'][i % 4],
  };
});

/* ==================================================================
 * 闪念（说说）
 * ================================================================== */
const recordContents = [
  '今天终于把这个 bug 解决了，原来是个类型断言写得不对……',
  '周末去爬山，山顶的风好大，但风景值得。',
  '新买的键盘到了，手感不错，写代码的欲望都变强了。',
  '凌晨三点，代码终于跑通了，睡了睡了。',
  '突然发现，坚持写博客已经第三年了。',
  '下班路上看到很好看的晚霞，随手拍了几张。',
  '今天给自己放了个假，什么都不做的一天。',
  '重构了一天的老代码，心情复杂。',
  '咖啡续命中，今天要上线。',
  '发现一个好的开源库，记录一下。',
  '下雨了，适合待在屋里看书。',
  '断更一天，明天补上。',
];

export const recordList: RecordItem[] = Array.from({ length: 14 }, (_, i) => {
  const d = new Date('2025-06-20T20:00:00');
  d.setDate(d.getDate() - i * 5 - 1);
  const imgCount = [0, 1, 2, 3, 4, 9][i % 6];
  return {
    id: i + 1,
    content: recordContents[i % recordContents.length],
    createTime: d.toISOString().slice(0, 19).replace('T', ' '),
    images: Array.from({ length: imgCount }, (_, j) => getCover(`record-${i}-${j}`, 800, 800)),
    mood: ['😀', '🤔', '😴', '🎉', '☕️', '🌧'][i % 6],
    location: ['广东 深圳', '云南 大理', '浙江 杭州', '', '北京', '西藏 拉萨'][i % 6],
    likeCount: (i * 11) % 60,
    commentCount: i % 4,
    comments: Array.from({ length: i % 4 }, (_, j) => ({
      id: j + 1,
      nickname: nicknames[(i + j) % nicknames.length],
      avatar: getCover(`r-avatar-${i}-${j}`, 80, 80),
      content: ['同感！', '太厉害了', '羡慕', '加油'][j % 4],
      createTime: d.toISOString().slice(0, 19).replace('T', ' '),
    })),
  };
});

/* ==================================================================
 * 友链
 * ================================================================== */
export const friendList: Web[] = [
  { id: 1, name: 'BitSpark 官方', url: 'https://bitspark.dev', avatar: getCover('fx-1', 200, 200), description: '一个热爱技术的开发者' },
  { id: 2, name: '南屿博客', url: 'https://example.com', avatar: getCover('fx-2', 200, 200), description: '记录技术与生活' },
  { id: 3, name: '青柠的小站', url: 'https://example.com', avatar: getCover('fx-3', 200, 200), description: '前端 / 设计 / 咖啡' },
  { id: 4, name: '拾光笔记', url: 'https://example.com', avatar: getCover('fx-4', 200, 200), description: '把时间捡起来' },
  { id: 5, name: 'Sonder', url: 'https://example.com', avatar: getCover('fx-5', 200, 200), description: '独立开发者' },
  { id: 6, name: '晚风轻语', url: 'https://example.com', avatar: getCover('fx-6', 200, 200), description: '随笔与摄影' },
  { id: 7, name: 'CodeRunner', url: 'https://example.com', avatar: getCover('fx-7', 200, 200), description: '全栈成长记' },
  { id: 8, name: '夜行者日志', url: 'https://example.com', avatar: getCover('fx-8', 200, 200), description: '深夜写代码的人' },
  { id: 9, name: '云端漫步', url: 'https://example.com', avatar: getCover('fx-9', 200, 200), description: '云原生 / DevOps' },
  { id: 10, name: '小满未满', url: 'https://example.com', avatar: getCover('fx-10', 200, 200), description: '刚刚好的人生' },
  { id: 11, name: '半糖', url: 'https://example.com', avatar: getCover('fx-11', 200, 200), description: '设计美学' },
  { id: 12, name: '林深见鹿', url: 'https://example.com', avatar: getCover('fx-12', 200, 200), description: '前端 / 摄影' },
];

/* ==================================================================
 * 赞助
 * ================================================================== */
export const sponsorTiers: SponsorTier[] = [
  { id: 1, name: '一杯奶茶', price: '¥ 9.9', amount: 9.9, color: '#e63946', icon: 'mug-hot', desc: '请我喝杯奶茶吧', rights: ['感谢名单展示', '专属徽章'] },
  { id: 2, name: '一顿午饭', price: '¥ 29.9', amount: 29.9, color: '#33a474', icon: 'utensils', desc: '让我吃饱继续写', rights: ['感谢名单展示', '专属徽章', '文章末尾署名'] },
  { id: 3, name: '一本书', price: '¥ 59', amount: 59, color: '#88619a', icon: 'book', desc: '知识就是力量', rights: ['感谢名单展示', '专属徽章', '文章末尾署名'] },
  { id: 4, name: '一杯好咖啡', price: '¥ 99', amount: 99, color: '#e4ae3a', icon: 'coffee', desc: '灵感来源', rights: ['感谢名单展示', '专属徽章', '文章末尾署名', '优先答疑'], hot: true },
  { id: 5, name: '一顿大餐', price: '¥ 199', amount: 199, color: '#f25e62', icon: 'drumstick-bite', desc: '豪华版支持', rights: ['全部权益', '首页特别鸣谢'] },
  { id: 6, name: '月度赞助', price: '¥ 399', amount: 399, color: '#4298b4', icon: 'heart', desc: '成为长期伙伴', rights: ['全部权益', '首页特别鸣谢', '友链优先展示'] },
  { id: 7, name: '定制赞助', price: '任意金额', amount: 999, color: '#f59e0b', icon: 'crown', desc: '随心支持', rights: ['全部权益', '深度交流'] },
];

export const sponsorRecords: SponsorRecord[] = [
  { id: 1, name: '林深见鹿', avatar: getCover('sp-1', 100, 100), amount: 99, tier: '一杯好咖啡', time: '2025-06-12', message: '继续加油！' },
  { id: 2, name: 'CodeRunner', avatar: getCover('sp-2', 100, 100), amount: 29.9, tier: '一顿午饭', time: '2025-06-08', message: '文章很有帮助' },
  { id: 3, name: '晚风', avatar: getCover('sp-3', 100, 100), amount: 199, tier: '一顿大餐', time: '2025-05-30', message: '' },
  { id: 4, name: '匿名用户', avatar: getCover('sp-4', 100, 100), amount: 9.9, tier: '一杯奶茶', time: '2025-05-22', message: '支持！' },
  { id: 5, name: 'Sonder', avatar: getCover('sp-5', 100, 100), amount: 59, tier: '一本书', time: '2025-05-14', message: '感谢分享' },
  { id: 6, name: '青柠的小站', avatar: getCover('sp-6', 100, 100), amount: 399, tier: '月度赞助', time: '2025-05-01', message: '长期支持' },
  { id: 7, name: '夜行者', avatar: getCover('sp-7', 100, 100), amount: 99, tier: '一杯好咖啡', time: '2025-04-25', message: '' },
];

export const brandPartners: BrandPartner[] = [
  { id: 1, name: 'NovaMind', logo: '/images/sponsors/novamind.svg', url: '#' },
  { id: 2, name: 'Prompt Harbor', logo: '/images/sponsors/prompt-harbor.svg', url: '#' },
  { id: 3, name: 'Xingyu Cloud', logo: '/images/sponsors/xingyu-cloud.svg', url: '#' },
  { id: 4, name: 'Beian Data', logo: '/images/sponsors/beian-data.svg', url: '#' },
];

/* ==================================================================
 * 足迹
 * ================================================================== */
export const footprintList: Footprint[] = [
  { id: 1, title: '洱海边的日落', description: '在双廊住了一周，每天看海发呆。', address: '云南 大理', longitude: 100.267, latitude: 25.606, cover: getCover('fp-1', 900, 600), createTime: '2025-04-18', images: [getCover('fp-1-a', 900, 600), getCover('fp-1-b', 900, 600)] },
  { id: 2, title: '外滩夜色', description: '人很多，但霓虹确实震撼。', address: '上海 黄浦', longitude: 121.49, latitude: 31.239, cover: getCover('fp-2', 900, 600), createTime: '2025-03-09', images: [getCover('fp-2-a', 900, 600)] },
  { id: 3, title: '西湖春行', description: '断桥残雪没看到，倒是人山人海。', address: '浙江 杭州', longitude: 120.155, latitude: 30.248, cover: getCover('fp-3', 900, 600), createTime: '2025-03-24', images: [getCover('fp-3-a', 900, 600)] },
  { id: 4, title: '布达拉宫前的清晨', description: '高原的日出比想象中更亮。', address: '西藏 拉萨', longitude: 91.117, latitude: 29.657, cover: getCover('fp-4', 900, 600), createTime: '2024-10-02', images: [getCover('fp-4-a', 900, 600)] },
  { id: 5, title: '洪崖洞的魔幻夜景', description: '导航在这里彻底失灵。', address: '重庆 渝中', longitude: 106.579, latitude: 29.562, cover: getCover('fp-5', 900, 600), createTime: '2024-09-14', images: [getCover('fp-5-a', 900, 600)] },
  { id: 6, title: '鼓浪屿的慢时光', description: '海风、老别墅，还有猫。', address: '福建 厦门', longitude: 118.067, latitude: 24.447, cover: getCover('fp-6', 900, 600), createTime: '2024-07-21', images: [getCover('fp-6-a', 900, 600)] },
  { id: 7, title: '雪后的故宫', description: '红墙白雪，人少的时候最好看。', address: '北京 东城', longitude: 116.397, latitude: 39.918, cover: getCover('fp-7', 900, 600), createTime: '2024-01-07', images: [getCover('fp-7-a', 900, 600)] },
  { id: 8, title: '海边的小城', description: '凌晨四点的海，只有浪声。', address: '山东 青岛', longitude: 120.383, latitude: 36.067, cover: getCover('fp-8', 900, 600), createTime: '2023-08-15', images: [getCover('fp-8-a', 900, 600)] },
];

/* ==================================================================
 * 里程碑
 * ================================================================== */
export const milestoneList: Milestone[] = [
  { id: 1, title: '写下第一行代码', date: '2018-09-01', description: '大学第一门编程课，用 C 语言打印了一句 Hello World。', tag: '起点', icon: 'flag', color: '#e63946' },
  { id: 2, title: '第一次做个人网站', date: '2019-05-20', description: '用 HTML + CSS 手写了一个静态简历页，虽然很丑但很开心。', tag: '成长', icon: 'laptop-code', color: '#33a474' },
  { id: 3, title: '拿到第一个实习 offer', date: '2020-07-15', description: '正式踏入职场，开始接触真实的项目协作流程。', tag: '职场', icon: 'briefcase', color: '#e4ae3a' },
  { id: 4, title: '开源第一个项目', date: '2021-03-08', description: '把自用的工具库开源到 GitHub，收获了第一批 star。', tag: '开源', icon: 'code-branch', color: '#88619a' },
  { id: 5, title: '博客上线', date: '2021-06-18', description: '搭建了自己的博客，开始坚持写作。', tag: '写作', icon: 'pen-fancy', color: '#f25e62' },
  { id: 6, title: '第一篇文章被推荐', date: '2021-11-02', description: '一篇关于性能优化的文章上了技术社区首页。', tag: '写作', icon: 'fire', color: '#f59e0b' },
  { id: 7, title: '晋升为高级工程师', date: '2022-09-30', description: '从执行者变成了能独立带项目的角色。', tag: '职场', icon: 'arrow-up', color: '#4298b4' },
  { id: 8, title: '博客改版为 BitSpark', date: '2023-04-12', description: '重构了整个前台，采用了全新的设计语言。', tag: '里程碑', icon: 'rocket', color: '#e63946' },
  { id: 9, title: '开始写技术专栏', date: '2024-01-20', description: '系统性地输出 Vue3 源码解析系列。', tag: '写作', icon: 'book-open', color: '#88619a' },
  { id: 10, title: '累计 500 篇原创', date: '2025-05-06', description: '从量变到质变，写作已经成为习惯。', tag: '里程碑', icon: 'trophy', color: '#f25e62' },
];

/* ==================================================================
 * 装备
 * ================================================================== */
export const equipmentList: Equipment[] = [
  { id: 1, name: 'MacBook Pro 14" M3 Pro', description: '主力开发机，编译飞快', price: 16999, color: '#4b5563', category: '电脑', buyTime: '2024-03-15', cover: getCover('eq-1', 600, 400) },
  { id: 2, name: 'HHKB Professional HYBRID', description: '静电容键盘，手感上瘾', price: 2280, color: '#e5e7eb', category: '外设', buyTime: '2023-11-02', cover: getCover('eq-2', 600, 400) },
  { id: 3, name: 'Logitech MX Master 3S', description: '无线鼠标，多设备切换方便', price: 699, color: '#374151', category: '外设', buyTime: '2023-09-18', cover: getCover('eq-3', 600, 400) },
  { id: 4, name: 'Dell U2723QE 4K 显示器', description: '27 寸 4K，颜色准', price: 3499, color: '#1f2937', category: '显示', buyTime: '2023-06-05', cover: getCover('eq-4', 600, 400) },
  { id: 5, name: 'Sony WH-1000XM5', description: '降噪神器，专注利器', price: 2399, color: '#111827', category: '音频', buyTime: '2023-02-11', cover: getCover('eq-5', 600, 400) },
  { id: 6, name: 'iPad Air 5', description: '看文档、做笔记', price: 4399, color: '#60a5fa', category: '平板', buyTime: '2022-12-20', cover: getCover('eq-6', 600, 400) },
  { id: 7, name: 'Herman Miller 椅子', description: '久坐不累的投资', price: 8900, color: '#6b7280', category: '家具', buyTime: '2022-08-08', cover: getCover('eq-7', 600, 400) },
  { id: 8, name: 'BenQ ScreenBar', description: '屏幕挂灯，夜间护眼', price: 899, color: '#f59e0b', category: '照明', buyTime: '2022-05-19', cover: getCover('eq-8', 600, 400) },
];

/* ==================================================================
 * 鱼塘（RSS 聚合）
 * ================================================================== */
const rssSources = ['阮一峰的网络日志', '酷 壳 – CoolShell', 'V2EX', '掘金前端', 'InfoQ 中文', '少数派', '奇舞周刊', 'web.dev'];
const rssTitles = [
  '科技爱好者周刊：第 300 期',
  '如何优雅地管理前端依赖',
  'Rust 在 WebAssembly 中的实践',
  '一次 React 状态管理的重构思考',
  '为什么你的 CI 越来越慢',
  '从零搭建一个设计系统',
  '分布式系统中的一致性模型',
  '写给程序员的效率工具清单',
  '前端监控体系搭建指南',
  '大型项目中的 TypeScript 最佳实践',
  'Vite 6 新特性一览',
  '如何做好 Code Review',
];

export const rssList: Rss[] = Array.from({ length: 24 }, (_, i) => {
  const d = new Date('2025-06-20T08:00:00');
  d.setDate(d.getDate() - i * 2 - 1);
  return {
    id: i + 1,
    title: rssTitles[i % rssTitles.length],
    link: 'https://example.com/post/' + (i + 1),
    author: rssSources[i % rssSources.length],
    avatar: getCover(`rss-${i}`, 100, 100),
    cover: i % 3 === 0 ? getCover(`rss-cover-${i}`, 700, 400) : undefined,
    description:
      '这是一篇来自外部订阅源的文章摘要。此处内容为静态虚拟数据，用于展示鱼塘页面的瀑布流与信息层级结构，不指向真实链接。',
    createTime: d.toISOString().slice(0, 19).replace('T', ' '),
    source: rssSources[i % rssSources.length],
  };
});

/* ==================================================================
 * 回声（评论聚合）
 * ================================================================== */
export const echoList: Echo[] = Array.from({ length: 20 }, (_, i) => {
  const d = new Date('2025-06-21T15:00:00');
  d.setDate(d.getDate() - i - 1);
  return {
    id: i + 1,
    nickname: nicknames[i % nicknames.length],
    avatar: getCover(`echo-${i}`, 100, 100),
    content: comments[i % comments.length] + ' ' + (i % 2 === 0 ? '顺便问下源码在哪里能看到？' : ''),
    articleTitle: rssTitles[i % rssTitles.length],
    articleId: (i % 40) + 1,
    createTime: d.toISOString().slice(0, 19).replace('T', ' '),
    tone: i % 4,
  };
});
