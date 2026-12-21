<template>
  <div
    class="textbox"
    :class="attrs.class"
    @input="updateValidity"
    @change="updateValidity"
    @invalid.capture="updateValidity">
    <u-label :for="id" :class="labelClass"><slot name="label" /></u-label>
    <input
      v-bind="inputAttrs()"
      :id="id"
      :aria-describedby="describedBy()"
      class="textbox__control" />
    <slot name="actions" />
    <u-field-error :id="errorId">
      <slot name="error" :validity="validity" />
    </u-field-error>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef, useAttrs } from "vue";

defineOptions({ name: "u-textbox", inheritAttrs: false });

const props = defineProps<{
  /** Unique ID for the input and its associated error message. */
  id: string;
  /** Class applied to the field's label for layout. */
  labelClass?: string;
}>();

const attrs = useAttrs();
const errorId = computed(() => `textbox__${props.id}-error`);
const validity = shallowRef<ValidityState | null>(null);
const inputAttrs = () =>
  Object.fromEntries(
    Object.entries(attrs).filter(([name]) => name !== "class"),
  );
const describedBy = () =>
  [attrs["aria-describedby"], errorId.value]
    .filter((value) => typeof value === "string" && value.trim())
    .join(" ");

const updateValidity = (event: Event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.id !== props.id) {
    return;
  }

  const state = input.validity;
  validity.value = {
    badInput: state.badInput,
    customError: state.customError,
    patternMismatch: state.patternMismatch,
    rangeOverflow: state.rangeOverflow,
    rangeUnderflow: state.rangeUnderflow,
    stepMismatch: state.stepMismatch,
    tooLong: state.tooLong,
    tooShort: state.tooShort,
    typeMismatch: state.typeMismatch,
    valid: state.valid,
    valueMissing: state.valueMissing,
  };
};
</script>

<style lang="scss">
.textbox {
  &:has(.textbox__control:user-invalid) {
    --field-error-display: block;
  }
}

.textbox__control {
  grid-area: var(--textbox-control-grid-area, auto);

  &:user-invalid {
    background-color: var(--global-danger-background-color);
    border-color: var(--global-danger-border-color);
    color: var(--global-danger-body-color);
  }
}
</style>
