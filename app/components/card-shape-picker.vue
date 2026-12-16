<template>
  <div class="card-shape-picker">
    <label class="card-shape-picker__label" for="card-shape"
      >Try a card shape</label
    >
    <select id="card-shape" v-model="shape" class="card-shape-picker__select">
      <option v-for="[value, label] of cardShapes" :key="value" :value="value">
        {{ label }}
      </option>
    </select>
    <p class="card-shape-picker__contrast-note">
      Shape previews are hidden in high contrast mode.
    </p>
  </div>
</template>

<script setup lang="ts">
import { cardShapes, useCardShape } from "~/composables/use-card-shape";

const shape = useCardShape();
</script>

<style lang="scss">
.card-shape-picker {
  display: grid;
  gap: var(--global-space-fixed-2);
  justify-self: center;
  max-inline-size: 100%;
}

.card-shape-picker__label {
  color: var(--global-title-color);
  font-weight: var(--global-font-weight-bold);
}

.card-shape-picker__select {
  min-block-size: var(--global-space-fixed-6);
  max-inline-size: 100%;
  padding: var(--global-space-fixed-2) var(--global-space-fixed-3);
  color: var(--global-title-color);
  background-color: var(--global-content-background-color);
  border: var(--global-border-width-2) solid var(--global-border-color);
  border-radius: var(--global-border-radius-1);
  font: inherit;

  &:focus-visible {
    outline: var(--global-border-width-2) solid var(--global-accent-color);
    outline-offset: var(--global-focus-outline-offset);
  }
}

.card-shape-picker__contrast-note {
  display: none;
  margin: 0;
}

@media (forced-colors: active) {
  .card-shape-picker__contrast-note {
    display: block;
  }
}
</style>
