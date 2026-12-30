<template>
  <label :for="props.for" class="label"><slot /></label>
</template>

<script setup lang="ts">
defineOptions({ name: "u-label" });

const props = defineProps<{
  /** ID of the input labelled by this text. */
  for: string;
}>();
</script>
