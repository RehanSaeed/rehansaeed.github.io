<template>
  <input class="textbox" />
</template>

<script setup lang="ts">
defineOptions({ name: "u-textbox" });
</script>

<style lang="scss">
.textbox {
  grid-area: var(--textbox-grid-area, auto);

  &:user-invalid {
    background-color: var(--global-danger-background-color);
    border-color: var(--global-danger-border-color);
    color: var(--global-danger-body-color);
  }
}
</style>
