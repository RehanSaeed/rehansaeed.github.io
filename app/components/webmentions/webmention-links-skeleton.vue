<template>
  <u-skeleton class="webmention-links-skeleton">
    <svg viewBox="0 0 500 30" xmlns="http://www.w3.org/2000/svg">
      <rect width="160" height="20" rx="8" />
      <rect x="175" y="5" width="100" height="16" rx="8" />
    </svg>
  </u-skeleton>
</template>

<script setup lang="ts">
defineOptions({ name: "u-webmention-links-skeleton" });
</script>

<style lang="scss">
@scope (.webmention-links-skeleton) to (:scope .webmention-links-skeleton) {
  :scope {
    block-size: 1.5rem;
  }
}
</style>
