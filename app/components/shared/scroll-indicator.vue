<template>
  <div class="scroll-indicator" />
</template>

<script setup lang="ts">
defineOptions({ name: "u-scroll-indicator" });
</script>

<style lang="scss">
@scope (.scroll-indicator) to (:scope .scroll-indicator) {
  :scope {
    background: linear-gradient(
      to right,
      var(--global-alternate-accent-color) 0%,
      var(--global-alternate-accent-color) 30%,
      var(--global-accent-color) 100%
    );

    position: fixed;
    inset-inline-start: 0;
    inset-block-start: 0;
    z-index: 9999;

    inline-size: 0%;
    block-size: 3px;

    animation: scroll-indicator 1s linear;
    animation-play-state: paused;
    animation-delay: calc(var(--scroll) * -1s);
    animation-iteration-count: 1;
    animation-fill-mode: both;
  }

  @keyframes scroll-indicator {
    to {
      inline-size: 100%;
    }
  }

  @supports (animation-timeline: scroll(root block)) {
    :scope {
      animation-delay: 0s;
      animation-duration: auto;
      animation-timeline: scroll(root block);
      animation-play-state: running;
    }
  }
}
</style>
