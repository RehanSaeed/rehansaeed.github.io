<template>
  <p class="field-error"><slot /></p>
</template>

<script setup lang="ts">
defineOptions({ name: "u-field-error" });
</script>

<style lang="scss">
.field-error {
  display: var(--field-error-display, none);
  grid-area: var(--field-error-grid-area, auto);
  margin: 0;
  text-align: center;
}
</style>
