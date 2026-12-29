<template>
  <p class="field-error"><slot /></p>
</template>

<script setup lang="ts">
defineOptions({ name: "u-field-error" });
</script>

<style lang="scss">
.field-error {
  color: var(--global-danger-text-color);
  margin: 0;
}
</style>
