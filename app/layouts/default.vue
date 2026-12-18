<template>
  <u-scroll-custom-property>
    <div id="app">
      <u-skip-link />

      <u-scroll-indicator />

      <u-navigation class="navigation" />

      <main id="main" class="main" tabindex="-1">
        <slot />
      </main>

      <u-footer class="footer" />
    </div>
  </u-scroll-custom-property>
</template>

<style lang="scss">
@use "~/assets/style/abstracts/breakpoints";

@scope (#app) to (:scope #app) {
  @include breakpoints.respond-above(xl) {
    .navigation {
      position: sticky;
      inset-block-start: 0;
      z-index: var(--global-z-index-navigation);
    }
  }

  .main {
    margin: 0 auto;
    padding-inline: var(--global-space-main);

    @include breakpoints.respond-below(sm) {
      padding-inline: 0;
    }
  }

  .footer {
    margin-block-start: var(--global-space-fluid-5);
  }
}
</style>
