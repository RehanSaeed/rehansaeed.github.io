<template>
  <div
    class="textbox"
    :class="attrs.class"
    @input="updateValidity"
    @change="updateValidity"
    @focusout="updateValidity"
    @invalid.capture="updateValidity">
    <u-label v-if="$slots.label" :for="id" :class="labelClass">
      <slot name="label" />
    </u-label>
    <input
      ref="inputElement"
      v-bind="inputAttrs()"
      :id="id"
      :aria-describedby="describedBy()"
      class="textbox__control"
      :class="controlClass" />
    <u-field-error
      v-if="$slots.error"
      :id="errorId"
      class="textbox__error"
      :class="errorClass">
      <slot name="error" :validity="validity" />
    </u-field-error>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  shallowRef,
  useAttrs,
  useSlots,
  type VNode,
} from "vue";

defineOptions({ name: "u-textbox", inheritAttrs: false });

const props = defineProps<{
  /** Unique ID for the input and its associated error message. */
  id: string;
  /** Class applied to the field's label for layout. */
  labelClass?: string;
  /** Class applied to the input control for layout. */
  controlClass?: string;
  /** Class applied to the error message for layout. */
  errorClass?: string;
}>();
defineSlots<{
  /** Accessible label for the input; use `aria-label` when no visible label is appropriate. */
  label?: () => VNode[];
  /** Optional error content, which can vary with the input's native validity. */
  error?: (props: { validity: ValidityState | null }) => VNode[];
}>();

const attrs = useAttrs();
const slots = useSlots();
const errorId = computed(() => `textbox__${props.id}-error`);
const inputElement = ref<HTMLInputElement | null>(null);
const validity = shallowRef<ValidityState | null>(null);
const inputAttrs = () =>
  Object.fromEntries(
    Object.entries(attrs).filter(([name]) => name !== "class"),
  );
const describedBy = () => {
  const ids = [
    attrs["aria-describedby"],
    slots.error ? errorId.value : undefined,
  ].filter((value) => typeof value === "string" && value.trim());
  return ids.length > 0 ? ids.join(" ") : undefined;
};

const isSameValidity = (left: ValidityState, right: ValidityState) =>
  left.badInput === right.badInput &&
  left.customError === right.customError &&
  left.patternMismatch === right.patternMismatch &&
  left.rangeOverflow === right.rangeOverflow &&
  left.rangeUnderflow === right.rangeUnderflow &&
  left.stepMismatch === right.stepMismatch &&
  left.tooLong === right.tooLong &&
  left.tooShort === right.tooShort &&
  left.typeMismatch === right.typeMismatch &&
  left.valid === right.valid &&
  left.valueMissing === right.valueMissing;

const syncValidity = () => {
  const state = inputElement.value?.validity;
  if (!state) {
    return;
  }

  const nextValidity: ValidityState = {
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
  if (!validity.value || !isSameValidity(validity.value, nextValidity)) {
    validity.value = nextValidity;
  }
};

/** Set native custom validity and refresh the exposed validation state. */
const setCustomValidity = (message: string) => {
  inputElement.value?.setCustomValidity(message);
  syncValidity();
};

defineExpose({ setCustomValidity });

const updateValidity = (event: Event) => {
  if (event.target === inputElement.value) {
    syncValidity();
  }
};

let associatedForm: HTMLFormElement | null = null;
const handleFormReset = () => {
  setTimeout(syncValidity, 0);
};
const syncAssociatedForm = () => {
  const nextForm = inputElement.value?.form ?? null;
  if (nextForm === associatedForm) {
    return;
  }

  associatedForm?.removeEventListener("reset", handleFormReset);
  associatedForm = nextForm;
  associatedForm?.addEventListener("reset", handleFormReset);
};

onMounted(syncAssociatedForm);
onUpdated(() => {
  syncAssociatedForm();
  syncValidity();
});
onBeforeUnmount(() => {
  associatedForm?.removeEventListener("reset", handleFormReset);
});
</script>

<style lang="scss">
.textbox__error {
  display: none;
}

.textbox:has(.textbox__control:user-invalid) .textbox__error {
  display: block;
}

.textbox__control {
  &:user-invalid {
    background-color: var(--global-danger-background-color);
    border-color: var(--global-danger-border-color);
    color: var(--global-danger-body-color);
  }
}
</style>
