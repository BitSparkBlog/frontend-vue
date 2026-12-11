import { defineStore } from 'pinia';
import { siteData } from './siteState';

export const useSiteStore = defineStore('site', () => ({
  data: siteData,
}));
