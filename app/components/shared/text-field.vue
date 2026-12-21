<template>
  <div
    class="text-field"
    @input="updateValidity"
    @change="updateValidity"
    @invalid.capture="updateValidity">
    <slot :input-id="id" :error-id="errorId" :validity="validity" />
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from "vue";

defineOptions({ name: "u-text-field" });

const props = defineProps<{
  /** Unique ID for the field's input and its associated error message. */
  id: string;
}>();

const errorId = computed(() => `text-field__${props.id}-error`);
const validity = shallowRef<ValidityState | null>(null);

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
.text-field {
  // The slotted input uses this public class so the field can expose validation.
  &:has(.text-field__control:user-invalid) {
    --field-error-display: block;
  }
}
</style>
