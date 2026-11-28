<script setup lang="ts">
/**
 * Panel —— 侧边栏面板统一容器（.panel + .panel__header）
 * padding 默认 true：Boolean prop 未传时 Vue 会当 false，必须显式声明默认值。
 *
 * 标题样式：[ 中文 ] + 英文副标题 + 渐变细线，
 * 括号与英文走主色，中文按正文字色，靠字距拉开层次。
 */
withDefaults(
  defineProps<{
    title?: string;
    /** 英文副标题，全大写显示，如 HOT ARTICLES */
    en?: string;
    icon?: string;
    padding?: boolean;
  }>(),
  { padding: true }
);
</script>

<template>
  <section class="panel hud-frame bg-surface dark:bg-black-b">
    <header v-if="title" class="panel__header">
      <div class="panel__row">
        <img v-if="icon" :src="icon" alt="" />
        <h3 class="panel__title">
          <span class="panel__brk" aria-hidden="true">[</span>{{ title }}<span class="panel__brk" aria-hidden="true">]</span>
        </h3>
      </div>
      <p v-if="en" class="panel__en">{{ en }}</p>
    </header>
    <div :class="padding === false ? '' : 'p-4'">
      <slot />
    </div>
  </section>
</template>
