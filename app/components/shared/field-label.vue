<template>
  <label :for="props.for" class="field-label"><slot /></label>
</template>

<script setup lang="ts">
defineOptions({ name: "u-field-label" });

const props = defineProps<{
  /** ID of the input labelled by this text. */
  for: string;
}>();
</script>
