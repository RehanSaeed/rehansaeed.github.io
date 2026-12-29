<template>
  <div>
    <u-button variant="secondary" @click="onClick">
      <u-icon name="simple-icons:buymeacoffee" inline />
      Buy me a Coffee
    </u-button>

    <u-dialogue
      title="Buy me a Coffee"
      :is-open="isDialogueOpen"
      :opener="opener"
      @close="close">
      <u-support-links />
    </u-dialogue>
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef } from "vue";

defineOptions({ name: "u-support-button" });
const isDialogueOpen = ref(false);
const opener = shallowRef<HTMLElement | null>(null);

const close = () => {
  isDialogueOpen.value = false;
};
const onClick = (event: MouseEvent) => {
  opener.value =
    event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
  isDialogueOpen.value = true;
};
</script>
