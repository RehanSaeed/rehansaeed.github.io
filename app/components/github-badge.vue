<template>
  <u-tooltip v-slot="{ trigger }" :text="tooltip">
    <a v-bind="trigger" class="github-badge" :href="href">
      <img
        class="github-badge__image"
        :alt="alt"
        height="30"
        :width="placeholderWidth"
        :src="src" />
    </a>
  </u-tooltip>
</template>

<script setup lang="ts">
defineProps<{
  /** Destination opened when the badge is activated. */
  href: string;
  /** URL of the badge image. */
  src: string;
  /** Accessible description of the badge and its current count. */
  alt: string;
  /**
   * Estimated width at 30px high, used only to reserve space before the badge loads.
   * The loaded badge keeps its natural width, which changes with its live count.
   */
  placeholderWidth: number;
  /** Explanation shown on hover or keyboard focus. */
  tooltip: string;
}>();
</script>

<style lang="scss">
@scope (.github-badge) to (:scope .github-badge) {
  :where(:scope) {
    --github-badge-image-height: 30px;
  }

  :scope {
    display: inline-flex;
    touch-action: manipulation;

    &:focus-visible {
      outline: var(--global-border-width-2) solid var(--global-accent-color);
      outline-offset: var(--global-focus-outline-offset);
    }
  }

  .github-badge__image {
    block-size: var(--github-badge-image-height);
    inline-size: auto;
  }
}
</style>
