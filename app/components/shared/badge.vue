<template>
  <span class="badge"><slot /></span>
</template>

<script setup lang="ts">
defineOptions({ name: "u-badge" });
</script>

<style scoped>
@scope (.badge) to (:scope .badge) {
  :scope {
    display: inline-flex;
    align-items: center;
    padding: var(--global-space-fixed-1) var(--global-space-fixed-2);
    border: var(--global-border-width-1) solid currentColor;
    border-radius: 999px;
    color: var(--global-accent-color);
    background-color: transparent;
    font-size: var(--global-font-size-1);
    line-height: var(--global-line-height-0);
  }
}
</style>
