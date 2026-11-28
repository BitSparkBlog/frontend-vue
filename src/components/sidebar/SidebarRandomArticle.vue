<script setup lang="ts">
import { articleList } from '@/mock';
import Panel from '../common/Panel.vue';
import FaIcon from '../common/FaIcon.vue';

function pickRandom() {
  const copy = [...articleList];
  const result = [];
  while (result.length < 5 && copy.length) {
    result.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  }
  return result;
}

const list = pickRandom();
</script>

<template>
  <Panel title="随机文章" en="RANDOM POSTS">
    <ul class="flex flex-col gap-3">
      <li v-for="item in list" :key="item.id">
        <RouterLink :to="`/article/${item.id}`" class="random-title">
          <FaIcon name="angle-right" size="12px" class="mr-1.5 text-primary" />
          {{ item.title }}
        </RouterLink>
      </li>
    </ul>
  </Panel>
</template>

<style scoped lang="scss">
.random-title {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 14px;
  line-height: 1.5;
  /* 压过 hud.scss 全局 a 链接蓝色规则（其 :not 链特异性更高） */
  color: var(--hud-white) !important;
  transition: color 0.25s, transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);

  &:hover {
    color: var(--hud-red) !important;
    /* 悬停时整行右移一点点，配合箭头形成方向感 */
    transform: translateX(3px);
  }
}
</style>
