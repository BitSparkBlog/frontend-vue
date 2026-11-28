<script setup lang="ts">
withDefaults(
  defineProps<{
    /** 顶部留白（用于 Hero 下方内容上浮） */
    overlap?: boolean;
    width?: string;
  }>(),
  {
    overlap: false,
    width: '',
  }
);
</script>

<template>
  <div class="container-page">
    <div
      :class="{ '-mt-8 relative z-10': overlap }"
      :style="width ? { maxWidth: width, margin: '0 auto' } : undefined"
    >
      <slot />
    </div>
  </div>
</template>
