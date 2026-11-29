export * from './site';
export * from './articles';
export * from './data';
export * from './resume';
export * from './my';

import { siteData } from '@/stores/siteState';

export const emojiBag = siteData.emojiBag;
export const typedWords = siteData.typedWords;
export const swiperList = siteData.swiper;
