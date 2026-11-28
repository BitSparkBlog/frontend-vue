<script setup lang="ts">
import SidebarAuthor from './SidebarAuthor.vue';
import SidebarHotArticle from './SidebarHotArticle.vue';
import SidebarRecordCarousel from './SidebarRecordCarousel.vue';
import SidebarRandomArticle from './SidebarRandomArticle.vue';
import SidebarComment from './SidebarComment.vue';
import SidebarRunTime from './SidebarRunTime.vue';
import SidebarStudy from './SidebarStudy.vue';
</script>

<template>
  <!--
    只在桌面出现（≥1024），移动端不显示。
    桌面：顶栏 60px 固定，top 留 16px 呼吸位，跟随页面吸顶，不做内部滚动。
  -->
  <aside class="hidden flex-col gap-5 lg:sticky lg:top-[76px] lg:flex lg:self-start">
    <SidebarAuthor />
    <SidebarHotArticle />
    <SidebarRecordCarousel />
    <SidebarRandomArticle />
    <SidebarComment />
    <SidebarRunTime />
    <SidebarStudy />
  </aside>
</template>
