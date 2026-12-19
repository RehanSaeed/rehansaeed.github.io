<template>
  <u-link-button class="skip-link" variant="contrast" href="#main"
    >Skip to content</u-link-button
  >
</template>

<script setup lang="ts">
defineOptions({ name: "u-skip-link" });
</script>

<style lang="scss" scoped>
@use "sass:map";
@use "~/assets/style/abstracts/breakpoints";

@scope (.skip-link) to (:scope .skip-link) {
  :scope {
    position: absolute;
    inset-inline: 0;
    z-index: var(--global-z-index-skip-link);

    margin-inline: auto;
    text-align: center;
    translate: 0 -110%;
    transition: translate var(--global-duration-2) var(--ease-in-out-cubic);
    inline-size: 10rem;
  }

  :scope:focus {
    translate: 0 var(--global-space-fixed-3);
  }

  :scope:focus-visible {
    outline: var(--global-border-width-2) solid var(--global-accent-color);
    outline-offset: var(--global-focus-outline-offset);
  }

  @media (width < map.get(breakpoints.$breakpoints, xl)) {
    :scope {
      inset-block-start: calc(2.5rem + 2 * var(--global-space-fluid-5));
      inset-inline-start: var(--global-space-fluid-5);
      inset-inline-end: auto;

      margin-inline: 0;
      translate: 0 -500%;
    }

    :scope:focus {
      translate: none;
    }
  }
}
</style>
