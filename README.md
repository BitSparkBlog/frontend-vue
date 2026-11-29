<div align="center">

<img src="./bitspark.png" alt="BitSpark Logo"/>

# BitSpark

**让每一比特都迸发火花**

一个基于 Vue 3 + Vite 构建的个人内容与展示站点，采用统一的终端 HUD 硬工业风设计语言。

</div>

## 关于项目

BitSpark 是 Sam 的个人博客站点，用于记录前端工程化、交互设计与开发过程中踩过的坑。站点内容目前均为静态虚拟数据，仅用于展示与学习。

- **作者**：Sam（孙栋梁）
- **定位**：全栈开发者
- **坐标**：河南 · 中国

## 项目来源

本站从开源项目 **ThriveX** 中汲取了不少灵感，在此感谢原作者的分享。

- **灵感来源**：ThriveX
- **作者网址**：[https://liuyuyang.net/](https://liuyuyang.net/)
- **GitHub 地址**：[https://github.com/LiuYuYang01/ThriveX-Blog](https://github.com/LiuYuYang01/ThriveX-Blog)

## 技术栈

<div align="center">

![Vue 3](https://img.shields.io/badge/Vue%203-35495E?logo=vuedotjs&logoColor=4FC08D)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![PHP 8](https://img.shields.io/badge/PHP%208-777BB4?logo=php&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?logo=mysql&logoColor=white)

</div>

| 分类 | 技术 |
| --- | --- |
| 框架 | Vue 3（Composition API、`<script setup lang="ts">`） |
| 构建 | Vite 6 + TypeScript 5 |
| 路由 | Vue Router 4 |
| 状态管理 | Pinia |
| 样式 | Tailwind CSS 4 + SCSS |
| 图标 | Remix Icon（统一封装为 `AppIcon`） |
| 内容渲染 | markdown-it + DOMPurify + highlight.js |
| 图表 | ECharts 5 |
| 工具 | dayjs |

## 功能页面

站点包含以下板块（均为前端路由，按需懒加载）：

| 路由 | 页面 | 说明 |
| --- | --- | --- |
| `/` | 首页 | Hero、分类卡、文章列表、技术栈、站点运行信息 |
| `/article/:id` | 文章详情 | Markdown 正文、目录、代码块、评论、点赞、上下篇 |
| `/cate/:id` | 分类 | 分类索引与文章列表 |
| `/tags` `/tag/:id` | 标签 | 标签墙与标签详情 |
| `/data` | 数据统计 | 站点指标、分类饼图、标签与归档读数 |
| `/album` | 相册 | 相册列表与照片预览 |
| `/wall` | 留言墙 | 发布留言、留言列表 |
| `/record` | 闪念 | 时间轴动态、点赞与评论 |
| `/friend` | 友链 | 本站信息、友链索引、申请入链 |
| `/sponsors` | 赞助 | 赞助档位与记录 |
| `/footprint` | 足迹 | ECharts 中国地图打点与旅行记录 |
| `/milestone` | 里程碑 | 站点大事记 |
| `/fishpond` | 鱼塘 | 碎片化内容 |
| `/echoes` | 回声 | 动态流与回声记录 |
| `/resume` | 简历 | 个人履历 |
| `/equipment` | 装备 | 设备清单 |
| `/my` | 关于我 | 站长介绍 |
| `/superadmin` | 管理控制台 | 独立全屏后台：仪表盘 + 文章/分类/标签/评论/留言/相册/友链/系统设置（当前为 mock 数据，未对接接口） |

## 本地运行

环境要求：Node.js 18+，推荐使用 pnpm。

```bash
# 安装依赖
pnpm install

# 启动开发服务器（热更新）
pnpm dev

# 类型检查
pnpm typecheck

# 生产构建
pnpm build

# 预览构建产物
pnpm preview
```

## 设计风格

全站采用统一的 **终端 HUD 硬工业风** 设计语言，规范详见 [`UI设计规范.md`](./UI设计规范.md) 与 [`板块标题样式规范.html`](./板块标题样式规范.html)：

- **配色**：主题红 `#e63946` + 黑 / 白 / 灰，深浅双主题
- **形态**：无圆角、无渐变发光、无阴影，1px 硬边 + 四角角标 + 网格底
- **语言**：方括号编号、终端读数、等宽字体、英文副标题
- **一致性**：深浅主题变量统一（`--hud-*` token），图标统一走 `AppIcon`

## 项目结构

```
src/
├── assets/          # 图片等静态资源
├── components/      # 通用与布局组件
│   ├── common/      # AppIcon、PageLoader、PageHeroHeader 等
│   └── layout/      # 顶栏、侧栏、页脚
├── composables/     # 组合式函数（如 usePageLoader）
├── mock/            # 静态模拟数据
├── router/          # 路由配置与滚动行为
├── stores/          # Pinia store（配置 / 主题）
├── styles/          # HUD 规范、全局样式、Tailwind 入口
├── types/           # TypeScript 类型定义
├── utils/           # 工具函数（markdown、日期格式化等）
└── views/           # 页面组件
```

## 作者

**Sam（孙栋梁）** — 全栈开发者

> 写点代码，也写点生活。

---

© BitSpark · Powered by Vue 3 + Vite
