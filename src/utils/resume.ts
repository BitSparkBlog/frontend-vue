import type { ResumeEducation, ResumeLink } from '@/types';

function text(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  return value === undefined || value === null ? '' : String(value).trim();
}

function textLines(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(text).filter(Boolean);
  return text(value)
    .split(/[\n；;]/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function educationItem(value: unknown): ResumeEducation | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  const item: ResumeEducation = {
    school: text(row.school),
    major: text(row.major),
    degree: text(row.degree),
    period: text(row.period),
    achievements: textLines(row.achievements),
  };
  return item.school || item.major || item.degree || item.period || item.achievements.length ? item : null;
}

function linkItem(value: unknown): ResumeLink | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  const url = text(row.url);
  if (!url) return null;
  return { label: text(row.label) || '相关链接', url, icon: text(row.icon) || 'globe' };
}

/** 教育背景兼容旧单对象，统一输出数组 */
export function normalizeResumeEducation(value: unknown): ResumeEducation[] {
  if (Array.isArray(value)) {
    return value.map(educationItem).filter((item): item is ResumeEducation => item !== null);
  }
  const item = educationItem(value);
  return item ? [item] : [];
}

/** 相关链接兼容旧 github / csdn / blog 对象，统一输出数组 */
export function normalizeResumeLinks(value: unknown): ResumeLink[] {
  if (Array.isArray(value)) {
    return value.map(linkItem).filter((item): item is ResumeLink => item !== null);
  }
  if (!value || typeof value !== 'object') return [];
  const row = value as Record<string, unknown>;
  return [
    { label: 'GitHub', url: text(row.github), icon: 'github' },
    { label: 'CSDN 技术博客', url: text(row.csdn), icon: 'csdn' },
    { label: '开源项目作品', url: text(row.blog), icon: 'blog' },
  ].filter((item) => item.url);
}
