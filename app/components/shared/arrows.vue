<template>
  <div class="arrows" :class="{ 'arrows--compact': props.size === 'compact' }">
    <div class="arrows__arrow arrows__arrow-1"></div>
    <div class="arrows__arrow arrows__arrow-2"></div>
    <div class="arrows__arrow arrows__arrow-3"></div>
    <div class="arrows__arrow arrows__arrow-4"></div>
    <div class="arrows__arrow arrows__arrow-5"></div>
    <div class="arrows__arrow arrows__arrow-6"></div>
    <div class="arrows__arrow arrows__arrow-7"></div>
  </div>
</template>

<script setup lang="ts">
import type { PropType } from "vue";

defineOptions({ name: "u-arrows" });

const props = defineProps({
  /** Visual size of the arrow divider. */
  size: {
    type: String as PropType<"default" | "compact">,
    default: "default",
  },
});
</script>

<style lang="scss">
@scope (.arrows) to (:scope .arrows) {
  :scope {
    --arrow-height: 1.2rem;
    --arrow-overlap: 0.0625rem;

    pointer-events: none;
  }

  :where(:scope).arrows--compact {
    --arrow-height: 1.2rem;
  }

  .arrows__arrow,
  .arrows__arrow::after {
    transition: background-color var(--global-duration-3) ease-out;
  }

  .arrows__arrow {
    background: var(--arrow-colour);
    block-size: var(--arrow-height);
    position: relative;
    z-index: var(--arrow-index);
  }
  .arrows__arrow::after {
    --arrow-file: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' preserveAspectRatio='none' width='1000' height='128'%3E%3Cpath fill='%23fff' d='m0 0 500 64 500-64v64l-500 64L0 64z'/%3E%3C/svg%3E");
    --arrow-mask: var(--arrow-file) 0% 100%/100% 200%;

    display: block;

    position: absolute;
    inset-inline-start: 0;
    inset-block-start: calc(100% - var(--arrow-overlap));

    background: var(--arrow-colour);
    content: "";
    mask: var(--arrow-mask);
    -webkit-mask: var(--arrow-mask);
    inline-size: 100%;
    block-size: calc(var(--arrow-height) + var(--arrow-overlap));
  }

  @supports (
    clip-path: shape(
        from 0 0,
        curve to 50% 100% with 20% 0 from origin / 40% 100% from origin,
        curve to 100% 0 with 60% 100% from origin / 80% 0 from origin,
        close
      )
  ) {
    .arrows__arrow::after {
      clip-path: shape(
        from 0 0,
        curve to 50% 100% with 20% 0 from origin / 40% 100% from origin,
        curve to 100% 0 with 60% 100% from origin / 80% 0 from origin,
        close
      );
      mask: none;
      -webkit-mask: none;
    }
  }

  .arrows__arrow-1 {
    background: transparent;
    margin-block-start: calc(var(--arrow-height) * -1);
  }
  .arrows__arrow-7 {
    margin-block-end: var(--arrow-height);
  }

  .arrows__arrow-1 {
    --arrow-colour: var(--global-background-color);
    --arrow-index: 8;
  }
  .arrows__arrow-2 {
    --arrow-colour: var(--global-arrows-color-1);
    --arrow-index: 7;
  }
  .arrows__arrow-3 {
    --arrow-colour: var(--global-arrows-color-2);
    --arrow-index: 6;
  }
  .arrows__arrow-4 {
    --arrow-colour: var(--global-arrows-color-3);
    --arrow-index: 5;
  }
  .arrows__arrow-5 {
    --arrow-colour: var(--global-arrows-color-4);
    --arrow-index: 4;
  }
  .arrows__arrow-6 {
    --arrow-colour: var(--global-arrows-color-5);
    --arrow-index: 3;
  }
  .arrows__arrow-7 {
    --arrow-colour: var(--global-arrows-color-6);
    --arrow-index: 2;
  }
}
</style>
