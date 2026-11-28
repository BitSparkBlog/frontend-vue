import type { Article, Cate, Tag } from '@/types';
import { cateList, tagList } from './site';
import { getCover } from '@/utils';

/* ------------------------------------------------------------------
 * 文章种子数据
 * ------------------------------------------------------------------ */
interface Seed {
  title: string;
  cate: number;
  tags: number[];
  abstract: string;
  top?: boolean;
  encrypt?: boolean;
}

const seeds: Seed[] = [
  {
    title: 'Vue3 组合式 API 完全指南：从 setup 到逻辑复用',
    cate: 1,
    tags: [1, 2, 3],
    abstract:
      '组合式 API 是 Vue3 最核心的变化。本文从 setup 语法糖、响应式原理、生命周期到自定义 Hook 的抽取，系统梳理组合式 API 的实践路径。',
    top: true,
  },
  {
    title: 'Vite 插件开发实战：写一个自动生成路由的插件',
    cate: 1,
    tags: [3, 6, 14],
    abstract: '约定式路由能大幅减少样板代码。本文基于 Vite 的插件钩子，实现一个扫描 pages 目录自动生成路由表的插件。',
    top: true,
  },
  {
    title: 'TailwindCSS v4 迁移笔记：从配置式到 CSS-first',
    cate: 1,
    tags: [5, 16, 3],
    abstract: 'v4 用 @theme 取代了 tailwind.config.js，自定义工具类与 dark variant 的写法都发生了变化。',
  },
  {
    title: 'Pinia 状态管理的五种设计模式',
    cate: 1,
    tags: [1, 17, 2],
    abstract: '从基础 Store 到组合式 Store、持久化、模块拆分，总结在实际项目中提炼出来的五种状态组织方式。',
  },
  {
    title: '手写一个 Masonry 瀑布流组件',
    cate: 1,
    tags: [1, 13, 15],
    abstract: 'React-masonry-css 很好用，但自己实现一遍才能理解高度分配与响应式列数的取舍。',
  },
  {
    title: 'React 18 并发特性在真实项目中的落地',
    cate: 1,
    tags: [4, 13],
    abstract: 'useTransition 与 useDeferredValue 到底该在什么场景用？本文用一次长列表搜索优化的经历来说明。',
  },
  {
    title: '从 0 到 1 实现一个 Markdown 渲染器',
    cate: 1,
    tags: [2, 14, 5],
    abstract: 'markdown-it、highlight.js、KaTeX 的组合与踩坑记录，包含代码块复制、行号、折叠等增强。',
  },
  {
    title: 'CSS 现代布局：Grid 与 Flex 的边界在哪里',
    cate: 1,
    tags: [15, 16],
    abstract: '很多人把 Grid 当成 Flex 的替代品，其实两者解决的是不同维度的问题。',
  },
  {
    title: '前端性能优化清单：从 FCP 到 INP',
    cate: 1,
    tags: [13, 3, 2],
    abstract: '整理了一份可执行的前端性能优化清单，每一项都标注了预期收益与实施成本。',
  },
  {
    title: 'TypeScript 类型体操入门：从 Partial 到递归类型',
    cate: 1,
    tags: [2, 14],
    abstract: '类型编程并不神秘，掌握条件类型、映射类型、infer 三件套就能写出绝大多数工具类型。',
  },
  {
    title: 'UniApp-X 开发跨端应用的体验与坑',
    cate: 1,
    tags: [19, 1],
    abstract: '一套代码同时跑 H5、小程序与 App，听起来很美好，实际开发中要注意很多平台差异。',
  },
  {
    title: 'CSS 变量驱动的暗色模式实现方案',
    cate: 1,
    tags: [15, 16, 5],
    abstract: '用 CSS 自定义属性 + class 切换，实现零闪烁、支持系统偏好跟随的暗色模式。',
  },
  {
    title: 'FastAPI 快速上手：从依赖注入到后台任务',
    cate: 2,
    tags: [7, 6],
    abstract: 'FastAPI 的依赖注入系统非常好用，本文结合一个真实的接口服务示例讲解它的设计思想。',
  },
  {
    title: 'PHP 接口安全审计实战：从请求分析到修复',
    cate: 2,
    tags: [8, 11],
    abstract: '记录一次对第三方 PHP 项目的安全审计过程，包括越权、SQL 注入、文件上传等常见问题。',
  },
  {
    title: 'MySQL 索引优化：为什么你的查询没走索引',
    cate: 2,
    tags: [11, 13],
    abstract: '通过 EXPLAIN 分析执行计划，总结出十种最常见导致索引失效的写法。',
  },
  {
    title: 'Node.js 流式处理大文件的最佳实践',
    cate: 2,
    tags: [6, 13],
    abstract: '用 Stream 处理 GB 级文件，避免把内存吃满。包含背压处理与管道组合的技巧。',
  },
  {
    title: '设计一个高可用的短链接服务',
    cate: 2,
    tags: [11, 6, 9],
    abstract: '从发号器、哈希算法到缓存穿透，拆解短链接系统的完整设计思路。',
  },
  {
    title: 'Docker 多阶段构建：把镜像从 1.2G 压到 80M',
    cate: 6,
    tags: [9, 13],
    abstract: '一次 Node 项目镜像瘦身的完整记录，包含依赖分层、构建缓存与 .dockerignore 技巧。',
  },
  {
    title: 'Nginx 反向代理配置速查手册',
    cate: 6,
    tags: [10, 9],
    abstract: '整理了一份常用的 Nginx 配置片段，涵盖负载均衡、HTTPS、跨域、静态资源缓存。',
  },
  {
    title: 'GitHub Actions 自动化部署全流程',
    cate: 6,
    tags: [18, 9, 10],
    abstract: '从代码提交到服务器自动更新，用 Actions 串起构建、测试与部署的完整链路。',
  },
  {
    title: '二叉树的四种遍历方式与常见变体',
    cate: 3,
    tags: [12],
    abstract: '前中后序与层序遍历的递归/迭代实现，以及它们的应用场景。',
  },
  {
    title: '动态规划入门：从背包问题到状态压缩',
    cate: 3,
    tags: [12],
    abstract: '把 DP 拆成「状态定义 + 转移方程 + 边界」三步，很多题目就不再可怕。',
  },
  {
    title: '并查集：解决连通性问题的利器',
    cate: 3,
    tags: [12],
    abstract: '路径压缩与按秩合并让并查集接近 O(1)，本文给出模板与四道典型例题。',
  },
  {
    title: '滑动窗口技巧总结',
    cate: 3,
    tags: [12, 14],
    abstract: '子数组/子串类问题的统一解法，配合两道硬题讲清窗口何时收缩。',
  },
  {
    title: '计算机网络：TCP 三次握手到底在确认什么',
    cate: 7,
    tags: [12],
    abstract: '从序列号同步的角度理解三次握手，以及为什么不是两次或四次。',
  },
  {
    title: '操作系统：进程与线程的本质区别',
    cate: 7,
    tags: [12],
    abstract: '从资源分配与调度单位两个维度，讲清楚进程和线程到底差在哪里。',
  },
  {
    title: '数据库原理：事务隔离级别与幻读',
    cate: 7,
    tags: [11, 12],
    abstract: '四种隔离级别各自的并发问题，以及 MySQL 是如何用间隙锁解决幻读的。',
  },
  {
    title: '写给自己的一封信：关于坚持这件事',
    cate: 5,
    tags: [20],
    abstract: '坚持写作三年，我最大的感受是：真正难的不是开始，而是把一件事重复做下去。',
  },
  {
    title: '城市漫步：在旧书店度过的一个下午',
    cate: 5,
    tags: [20],
    abstract: '偶然走进一家开了二十年的旧书店，闻着纸墨的味道，时间好像慢了下来。',
  },
  {
    title: '我的 2024 年终总结',
    cate: 5,
    tags: [20],
    abstract: '换了一份工作、上线了两个开源项目、读了 18 本书。记录一下这一年的得与失。',
  },
  {
    title: '深夜食堂：一个人也要好好吃饭',
    cate: 5,
    tags: [20],
    abstract: '加班回来给自己煮一碗面，是成年人最简单的治愈方式。',
  },
  {
    title: '关于「专注」这件小事',
    cate: 5,
    tags: [20],
    abstract: '信息过载的时代，能把注意力完整地交给一件事，本身就是一种稀缺能力。',
  },
  {
    title: '设计系统入门：从颜色开始建立秩序',
    cate: 4,
    tags: [15, 5],
    abstract: '一个可维护的设计系统，一定是从有限的设计令牌开始的。',
  },
  {
    title: '界面中的留白：less is more',
    cate: 4,
    tags: [15],
    abstract: '留白不是浪费空间，而是给视线留出呼吸的余地。',
  },
  {
    title: '暗色模式配色的一些经验',
    cate: 4,
    tags: [15, 16],
    abstract: '暗色模式不是把白色换成黑色那么简单，需要重新建立层级与对比。',
  },
  {
    title: '动效设计：让交互有温度的 8 个原则',
    cate: 4,
    tags: [15, 13],
    abstract: '好的动效是「感觉不到它的存在」，却让整个产品变得顺畅。',
  },
  {
    title: '微交互：按钮反馈如何做到恰到好处',
    cate: 4,
    tags: [15, 1],
    abstract: '从 hover、active、ripple 到爱心粒子，聊聊按钮反馈的层次设计。',
  },
  {
    title: 'Vue3 源码阅读：响应式系统是如何工作的',
    cate: 1,
    tags: [1, 14, 2],
    abstract: '从 reactive、effect、track、trigger 四个核心函数入手，拆解 Vue3 的响应式实现。',
  },
  {
    title: '从 Webpack 到 Vite：构建工具演进史',
    cate: 1,
    tags: [3, 14, 13],
    abstract: '为什么 Vite 在开发环境能这么快？ESM、esbuild 与按需编译是关键。',
  },
  {
    title: '一次线上白屏问题的排查记录',
    cate: 6,
    tags: [13, 10],
    abstract: '发布后部分用户白屏，最终定位到是一个 CSS 属性在低版本内核下解析失败。',
  },
  {
    title: '写给前端新人的学习路线',
    cate: 1,
    tags: [1, 2, 20],
    abstract: '不要一上来就追新框架，先把 HTML/CSS/JS 三大件打牢才是正解。',
  },
];

/* ------------------------------------------------------------------
 * 生成 Markdown 正文
 * ------------------------------------------------------------------ */
function buildContent(seed: Seed, index: number): string {
  const tagNames = seed.tags.map((id) => tagList.find((t) => t.id === id)?.name ?? '').filter(Boolean);
  return `> 本文收录于「${cateList.find((c) => c.id === seed.cate)?.name}」分类，涉及 ${tagNames.join('、')} 等技术点，全文约 1800 字，预计阅读 5 分钟。

## 背景

${seed.abstract}

在日常的开发中，我们经常会遇到类似的问题。下面结合一个具体的场景，把整个思路梳理一遍。

## 核心思路

解决这个问题的关键在于把复杂问题拆解成若干可验证的小步骤：

1. **明确输入与输出**：先定义清楚边界，再考虑实现细节。
2. **寻找最小可行方案**：不要一上来就追求完美，先让它跑起来。
3. **逐步迭代优化**：在可用的基础上做性能与可维护性优化。

## 代码实现

下面是一段示例代码：

\`\`\`ts
interface Options {
  /** 是否启用缓存 */
  cache?: boolean;
  /** 最大重试次数 */
  retry?: number;
}

export function createTask(options: Options = {}) {
  const { cache = true, retry = 3 } = options;
  let attempt = 0;

  return async function run<T>(fn: () => Promise<T>): Promise<T> {
    while (attempt < retry) {
      try {
        return await fn();
      } catch (err) {
        attempt += 1;
        if (attempt >= retry) throw err;
      }
    }
    throw new Error('unreachable');
  };
}
\`\`\`

如果想用更简洁的写法，也可以这样：

\`\`\`js
const pick = (obj, keys) =>
  keys.reduce((acc, key) => {
    if (key in obj) acc[key] = obj[key];
    return acc;
  }, {});
\`\`\`

## 注意事项

> ⚠️ 一定要处理边界情况，比如空数组、超长文本以及并发请求失败重试。

- 不要在循环里做重复计算；
- 异步操作记得加超时；
- 用户输入永远不可信，务必做校验。

## 效果对比

| 方案 | 首屏耗时 | 可维护性 | 实现成本 |
| --- | --- | --- | --- |
| 方案 A | 120ms | 一般 | 低 |
| 方案 B | 45ms | 良好 | 中 |
| 方案 C | 38ms | 优秀 | 高 |

## 小结

这个问题到这里就基本解决了（第 ${index + 1} 篇记录）。如果你有更好的思路，欢迎在评论区交流。

最后放一张示意图：

![示意图](${getCover(`article-${index}`, 900, 500)})
`;
}

/* ------------------------------------------------------------------
 * 组装文章列表
 * ------------------------------------------------------------------ */
function toCates(ids: number[]): Cate[] {
  return ids
    .map((id) => {
      const direct = cateList.find((c) => c.id === id);
      if (direct) return direct;
      for (const parent of cateList) {
        const child = parent.children?.find((c) => c.id === id);
        if (child) return child;
      }
      return undefined;
    })
    .filter(Boolean) as Cate[];
}

function toTags(ids: number[]): Tag[] {
  return ids.map((id) => tagList.find((t) => t.id === id)).filter(Boolean) as Tag[];
}

export const articleList: Article[] = seeds.map((seed, index) => {
  const id = index + 1;
  const daysAgo = index * 9 + 3;
  const base = new Date('2025-06-20T10:00:00');
  base.setDate(base.getDate() - daysAgo);
  const createTime = base.toISOString().slice(0, 19).replace('T', ' ');
  const update = new Date(base);
  update.setDate(update.getDate() + ((index % 5) - 2));
  const updateTime = update.toISOString().slice(0, 19).replace('T', ' ');

  return {
    id,
    title: seed.title,
    abstract: seed.abstract,
    content: buildContent(seed, index),
    cover: getCover(`cover-${id}`, 900, 560),
    createTime,
    updateTime,
    cateList: toCates([seed.cate]),
    tagList: toTags(seed.tags),
    readCount: 300 + ((id * 137) % 4200),
    likeCount: 12 + ((id * 53) % 220),
    shareCount: 4 + ((id * 7) % 40),
    commentCount: 3 + ((id * 17) % 46),
    isEncrypt: !!seed.encrypt,
    config: {
      top: !!seed.top,
      status: id % 11 === 0 ? 'no_home' : 'default',
      cover: getCover(`cover-${id}`, 900, 560),
      type: 'default',
    },
  };
});

/* -------------------- 辅助查询函数 -------------------- */
export function getArticleById(id: number | string): Article | undefined {
  return articleList.find((a) => String(a.id) === String(id));
}

/** 首页可见文章（过滤 no_home） */
export function getHomeArticles(): Article[] {
  return articleList.filter((a) => a.config?.status !== 'no_home');
}

/** 按分类取文章 */
export function getArticlesByCate(cateId: number | string): Article[] {
  return articleList.filter((a) => a.cateList?.some((c) => String(c.id) === String(cateId)));
}

/** 按标签取文章 */
export function getArticlesByTag(tagId: number | string): Article[] {
  return articleList.filter((a) => a.tagList?.some((t) => String(t.id) === String(tagId)));
}

/** 热门文章（按阅读量） */
export function getHotArticles(size = 5): Article[] {
  return [...articleList].sort((a, b) => (b.readCount ?? 0) - (a.readCount ?? 0)).slice(0, size);
}

/** 随机文章 */
export function getRandomArticles(size = 6): Article[] {
  const copy = [...articleList];
  const result: Article[] = [];
  while (result.length < size && copy.length) {
    result.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  }
  return result;
}

/** 相邻文章 */
export function getAdjacentArticle(id: number) {
  const idx = articleList.findIndex((a) => a.id === id);
  return {
    prev: idx > 0 ? articleList[idx - 1] : undefined,
    next: idx >= 0 && idx < articleList.length - 1 ? articleList[idx + 1] : undefined,
  };
}

/** 归档：按年-月分组 */
export function getArchive() {
  const map = new Map<string, Article[]>();
  for (const article of articleList) {
    const key = article.createTime.slice(0, 7);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(article);
  }
  return [...map.entries()]
    .map(([key, list]) => ({
      year: Number(key.slice(0, 4)),
      month: Number(key.slice(5, 7)),
      label: `${key.slice(0, 4)} 年 ${key.slice(5, 7)} 月`,
      articles: list.sort((a, b) => (a.createTime < b.createTime ? 1 : -1)),
      words: list.reduce((sum, a) => sum + (a.content?.replace(/\s+/g, '').length ?? 0), 0),
    }))
    .sort((a, b) => (a.label < b.label ? 1 : -1));
}
