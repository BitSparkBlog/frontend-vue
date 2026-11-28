<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import FaIcon from '../common/FaIcon.vue';

const route = useRoute();
/*
 * 首页不放闪念入口：首屏右侧已经有主题过渡和浮动球，
 * 再叠一个胶囊按钮会和侧边栏卡片挤在一起；其余页面保留。
 */
const visible = computed(() => route.path !== '/' && !route.path.startsWith('/record'));
const label = '闪念';
</script>

<template>
  <RouterLink
    v-if="visible"
    to="/record"
    class="record-entry"
    :title="label"
  >
    <FaIcon name="bolt" class="text-base" />
    <span class="record-entry__text">{{ label }}</span>
  </RouterLink>
</template>

<style scoped lang="scss">
.record-entry {
  position: fixed;
  right: 24px;
  bottom: 88px;
  z-index: 89;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border-radius: 999px;
  color: #fff;
  font-size: 14px;
  background: linear-gradient(135deg, #e63946, #f4827d);
  box-shadow: 0 6px 20px -4px rgb(230 57 70 / 60%);
  transition: all 0.3s cubic-bezier(0.22, 1, 0.36, 1);

  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 10px 26px -4px rgb(230 57 70 / 80%);
  }

  &__text {
    max-width: 0;
    overflow: hidden;
    white-space: nowrap;
    opacity: 0;
    transition: all 0.3s;
  }

  &:hover &__text {
    max-width: 60px;
    opacity: 1;
  }

  @media (max-width: 767px) {
    right: 16px;
    bottom: 132px;
  }
}
</style>
