<template>
  <p class="field-error"><slot /></p>
</template>

<script setup lang="ts">
defineOptions({ name: "u-field-error" });
</script>

<style lang="scss">
.field-error {
  margin: 0;
  text-align: center;
}
</style>
