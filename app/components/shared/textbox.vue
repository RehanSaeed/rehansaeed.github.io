<template>
  <input
    v-bind="$attrs"
    :id="id"
    class="textbox__input"
    :aria-describedby="describedBy()" />
  <p :id="errorId" class="textbox__error">{{ error }}</p>
</template>

<script setup lang="ts">
import { computed, useAttrs } from "vue";

defineOptions({ name: "u-textbox", inheritAttrs: false });

const props = defineProps<{
  /** Unique input ID, also used to create its error message ID. */
  id: string;
  /** Guidance displayed when the browser considers the input user-invalid. */
  error: string;
}>();
const attrs = useAttrs();
const errorId = computed(() => `textbox__${props.id}-error`);
const describedBy = () =>
  [attrs["aria-describedby"], errorId.value]
    .filter((value) => typeof value === "string" && value.trim())
    .join(" ");
</script>

<style lang="scss">
// Set these inherited properties when the input and error occupy a parent grid.
.textbox__input {
  grid-area: var(--textbox-input-grid-area, auto);

  &:user-invalid {
    background-color: var(--global-danger-background-color);
    border-color: var(--global-danger-border-color);
    color: var(--global-danger-body-color);
  }
}

.textbox__error {
  display: none;
  grid-area: var(--textbox-error-grid-area, auto);
  margin: 0;
  text-align: center;
}

.textbox__input:user-invalid + .textbox__error {
  display: block;
}
</style>
