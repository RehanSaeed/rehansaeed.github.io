<template>
  <u-text-field
    :id="id"
    v-slot="{ inputId, errorId, validity }"
    :class="attrs.class">
    <u-field-label :for="inputId" :class="labelClass"
      ><slot name="label"
    /></u-field-label>
    <u-textbox
      v-bind="inputAttrs"
      :id="inputId"
      :aria-describedby="describedBy(errorId)"
      class="text-field__control" />
    <slot name="actions" />
    <u-field-error :id="errorId">
      <slot name="error" :validity="validity" />
    </u-field-error>
  </u-text-field>
</template>

<script setup lang="ts">
import { computed, useAttrs } from "vue";

defineOptions({ name: "u-input-field", inheritAttrs: false });

defineProps<{
  /** Unique ID for the input and its associated error message. */
  id: string;
  /** Class applied to the field's label for layout. */
  labelClass?: string;
}>();

const attrs = useAttrs();
const inputAttrs = computed(() =>
  Object.fromEntries(
    Object.entries(attrs).filter(([name]) => name !== "class"),
  ),
);
const describedBy = (errorId: string) =>
  [attrs["aria-describedby"], errorId]
    .filter((value) => typeof value === "string" && value.trim())
    .join(" ");
</script>
