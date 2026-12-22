<template>
  <div
    class="textbox"
    :class="attrs.class"
    @input="updateValidity"
    @change="updateValidity"
    @focusout="updateValidity"
    @invalid.capture="updateValidity">
    <input
      ref="inputElement"
      v-bind="inputAttrs()"
      :id="id"
      class="textbox__control"
      :class="controlClass" />
  </div>
</template>

<script setup lang="ts">
import {
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  shallowRef,
  useAttrs,
} from "vue";

defineOptions({ name: "u-textbox", inheritAttrs: false });

defineProps<{
  /** Unique ID for the input. */
  id: string;
  /** Class applied to the input control for layout. */
  controlClass?: string;
}>();
const emit = defineEmits<{
  /** Native validation state after input interaction or a programmatic change. */
  "validity-change": [validity: ValidityState];
}>();

const attrs = useAttrs();
const inputElement = ref<HTMLInputElement | null>(null);
const validity = shallowRef<ValidityState | null>(null);
const inputAttrs = () =>
  Object.fromEntries(
    Object.entries(attrs).filter(([name]) => name !== "class"),
  );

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
    emit("validity-change", nextValidity);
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
.textbox__control {
  &:user-invalid {
    background-color: var(--global-danger-background-color);
    border-color: var(--global-danger-border-color);
    color: var(--global-danger-body-color);
  }
}
</style>
