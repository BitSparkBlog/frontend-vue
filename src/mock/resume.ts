import type { Resume } from '@/types';
import { getCover } from '@/utils';
import samAvatar from '@/assets/image/sam.png';

export const resumeData: Resume = {
  personalInfo: {
    name: '比特君',
    title: '前端开发工程师',
    age: '26 岁',
    location: '广东 深圳',
    avatar: samAvatar,
    contact: {
      phone: '138-0000-0000',
      email: 'hello@bitspark.dev',
      github: 'https://github.com/bitspark',
    },
  },
  advantages: [
    '4 年前端开发经验，熟悉主流框架与工程化体系',
    '有从 0 到 1 独立搭建中后台系统的完整经验',
    '注重代码质量，主导过团队代码规范与组件库建设',
    '良好的沟通与协作能力，能承担跨团队的技术方案设计',
  ],
  links: {
    github: 'https://github.com/bitspark',
    csdn: 'https://blog.csdn.net',
    blog: 'https://bitspark.dev',
  },
  skills: [
    'Vue3(95%)',
    'React(85%)',
    'TypeScript(90%)',
    'Vite(90%)',
    'TailwindCSS(88%)',
    'Node.js(75%)',
    'Pinia(85%)',
    'Sass(80%)',
    'FastAPI(70%)',
    'MySQL(72%)',
    'Docker(68%)',
    'Git(88%)',
  ],
  workExperience: [
    {
      company: '某科技有限公司',
      position: '高级前端开发工程师',
      period: '2022.09 - 至今',
      responsibilities: [
        '负责公司核心中后台系统的前端架构设计与迭代维护',
        '主导前端工程化改造，构建耗时从 6 分钟降至 40 秒',
        '沉淀内部组件库与 Hooks 集合，覆盖 80% 业务场景',
        '参与技术评审与 Code Review，带教 2 名初级工程师',
      ],
    },
    {
      company: '某互联网公司',
      position: '前端开发工程师',
      period: '2020.07 - 2022.08',
      responsibilities: [
        '负责电商 C 端页面的开发与性能优化，LCP 提升 42%',
        '搭建活动页可视化搭建平台，运营自助率提升至 90%',
        '配合后端完成接口联调与埋点数据上报体系',
      ],
    },
  ],
  projects: [
    {
      name: 'BitSpark 内容站点',
      role: '项目负责人 / 全栈开发',
      period: '2023.04 - 至今',
      description: [
        '一个现代化的个人博客系统，包含前台展示、管理后台与服务端 API 三部分。',
        '前台支持文章、相册、留言墙、闪念、足迹、里程碑等丰富内容形态。',
      ],
      techStack: {
        frontend: 'Next.js / React / TypeScript / TailwindCSS',
        backend: 'PHP / FastAPI / MySQL',
        deployment: 'Docker / Nginx / GitHub Actions',
      },
      highlights: [
        '自定义 Markdown 渲染管线，支持代码高亮、公式、图片预览',
        '基于 CSS 变量 + class 的零闪烁暗色模式',
        '瀑布流、时间轴、粒子动画等多种高级交互效果',
      ],
      challenges: [
        '首屏渲染性能优化，通过图片懒加载与代码分割将 LCP 降低至 1.2s',
        '多端一致的暗色模式与主题过渡动画实现',
      ],
      achievements: ['累计 500+ star', '被多个技术社区推荐'],
      repositories: [{ name: 'GitHub', url: 'https://github.com/bitspark' }],
    },
    {
      name: '企业级中后台管理平台',
      role: '前端负责人',
      period: '2022.10 - 2024.06',
      description: ['面向 B 端的综合管理平台，覆盖权限、审批、报表等十余个业务模块。'],
      techStack: {
        frontend: 'Vue3 / Vite / Pinia / Element Plus',
        backend: 'Java / Spring Boot',
        deployment: 'Docker / K8s',
      },
      highlights: ['基于 RBAC 的动态权限路由', '统一的可配置化表单引擎', '微前端架构，支持多团队并行开发'],
      challenges: ['复杂表单的性能问题，通过虚拟滚动与分片渲染解决'],
      achievements: ['支撑日均 3 万+ 请求', '获得公司年度优秀项目奖'],
    },
  ],
  education: {
    school: '某某大学',
    major: '计算机科学与技术',
    degree: '本科',
    period: '2016.09 - 2020.06',
    achievements: ['连续三年获得校级奖学金', '担任计算机协会技术部部长', 'ACM 校赛二等奖'],
  },
};

export const resumeCover = getCover('resume-avatar', 300, 300);
