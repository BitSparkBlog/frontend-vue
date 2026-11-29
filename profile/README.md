<div align="center">

<img src="../bitspark.png" alt="BitSpark" width="118" />

# BitSpark

**让每一比特都迸发火花**

`[ STATUS: ACTIVE ]` &nbsp; `[ STACK: VUE 3 + THINKPHP ]` &nbsp; `[ STYLE: HUD / INDUSTRIAL ]`

![Vue 3](https://img.shields.io/badge/Vue%203-35495E?logo=vuedotjs&logoColor=4FC08D)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![PHP 8](https://img.shields.io/badge/PHP%208-777BB4?logo=php&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?logo=mysql&logoColor=white)

</div>

---

## // 01 关于组织

BitSpark 是一个个人技术与内容展示站点开源组织，记录前端工程化、交互设计、后端接口开发与踩坑实践。

站点采用统一的 **终端 HUD 硬工业风** 设计语言：黑白红配色、1px 硬边、四角角标、网格底、终端编号读数，深浅双主题一致。内容数据全部来自真实数据库接口，不使用虚拟数据兜底。

## // 02 仓库索引

| 编号 | 仓库 | 说明 | 技术栈 |
| --- | --- | --- | --- |
| `[ 01 ]` | [frontend-vue](https://github.com/BitSparkBlog/frontend-vue) | 站点前台 + 全屏管理后台，按页面/版块独立请求接口 | Vue 3、Vite、TypeScript、Pinia、Tailwind CSS、SCSS |
| `[ 02 ]` | [backend-thinkphp](https://github.com/BitSparkBlog/backend-thinkphp) | 站点 API 服务与数据库结构、种子数据、迁移脚本 | ThinkPHP 8、PHP 8、MySQL 5.7、JWT |

## // 03 项目亮点

- **真实数据链路**：文章、分类、标签、留言、友链、轮播、统计与动态均来自数据库接口；接口为空时展示空状态，不做 mock 兜底。
- **统一配置中心**：站点信息、SEO、备案、页脚、品牌 Logo / favicon、技术栈、社交图标、建站时间均可在后台一次保存并即时生效。
- **按版块加载**：启动只加载基础配置，各页面挂载后再请求对应 section，避免全量 bootstrap 带来的冗余请求。
- **鉴权与安全**：JWT 登录、图形验证码、上传 MIME 与大小校验、配置字段白名单、UUID 作为所有记录 ID。
- **全端适配**：桌面与移动端一致的 HUD 视觉，轮播支持触摸切换，响应式布局覆盖各内容页与后台。

## // 04 设计语言

| 项目 | 规范 |
| --- | --- |
| 主题色 | `#e63946`（HUD 红），黑白灰为辅 |
| 形态 | 无圆角、无阴影、无渐变发光；1px 硬边 + 四角角标 + 网格底 |
| 排版 | 等宽字体、方括号编号、终端读数、英文副标题 |
| 图标 | Remix Icon，统一封装为 `AppIcon` |
| 主题 | `--hud-*` CSS 变量驱动深浅双主题 |

详细规范见前台仓库 [`UI设计规范.md`](https://github.com/BitSparkBlog/frontend-vue/blob/main/UI设计规范.md) 与 [`板块标题样式规范.html`](https://github.com/BitSparkBlog/frontend-vue/blob/main/板块标题样式规范.html)。

## // 05 本地运行

```bash
# 前台
git clone https://github.com/BitSparkBlog/frontend-vue.git
cd frontend-vue
pnpm install
pnpm dev

# 后端（需 PHP 8 + MySQL，按 README 配置 .env 并导入 database/ 下的 SQL）
git clone https://github.com/BitSparkBlog/backend-thinkphp.git
```

## // 06 致谢

本站从开源项目 [ThriveX](https://github.com/LiuYuYang01/ThriveX-Blog) 中汲取了不少灵感，在此感谢原作者的分享。

---

<div align="center">

© BitSpark · Powered by Vue 3 + Vite + ThinkPHP

</div>
