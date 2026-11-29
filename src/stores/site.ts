import { defineStore } from 'pinia';
import { toRef } from 'vue';
import { loadBase, siteData, siteState } from './siteState';

export const useSiteStore = defineStore('site', () => ({
  data: siteData,
  loading: toRef(siteState, 'loading'),
  loaded: toRef(siteState, 'loaded'),
  error: toRef(siteState, 'error'),
  load: loadBase,
}));
