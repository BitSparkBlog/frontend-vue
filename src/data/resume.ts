import { siteData } from '@/stores/siteState';
import type { Resume } from '@/types';

export const resumeData = siteData.resumeData as Resume;

export function getResumeCover(): string {
  return resumeData.personalInfo?.avatar ?? '';
}
