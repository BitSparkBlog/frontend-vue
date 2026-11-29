/**
 * 图标选择器候选集。
 * 每个名字都必须能被 AppIcon 的映射表解析，避免出现空白图标。
 */
export interface IconGroup {
  label: string;
  en: string;
  names: string[];
}

export const ICON_GROUPS: IconGroup[] = [
  {
    label: '技术栈',
    en: 'TECH',
    names: [
      'vuejs', 'react', 'js', 'node-js', 'html5', 'css3-alt',
      'vite', 'webpack', 'sass', 'wind', 'git-alt', 'docker',
      'python', 'figma', 'linux', 'nginx', 'server', 'database',
      'code', 'codebranch', 'cube', 'laptop-code', 'blog',
    ],
  },
  {
    label: '社交',
    en: 'SOCIAL',
    names: [
      'github', 'gitee', 'qq', 'weixin', 'weibo', 'zhihu',
      'csdn', 'juejin', 'globe', 'envelope', 'phone',
    ],
  },
  {
    label: '通用',
    en: 'COMMON',
    names: [
      'search', 'plus', 'check', 'copy', 'link', 'eye',
      'location-dot', 'clock', 'calendar-days', 'circle-user', 'shield', 'comments',
      'user', 'heart', 'layer-group', 'chart-pie', 'bullseye', 'briefcase',
      'brain', 'book-open', 'bolt', 'desktop', 'images', 'graduation-cap',
      'fire', 'handshake', 'medal', 'star', 'flask', 'coffee',
      'book', 'flag', 'rocket', 'trophy', 'palette', 'pen-fancy',
    ],
  },
];

export const ICON_TOTAL = ICON_GROUPS.reduce((sum, group) => sum + group.names.length, 0);
