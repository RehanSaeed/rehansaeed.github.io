<template>
  <nav class="navigation">
    <u-link-button class="navigation__image-container" label="Home" to="/">
      <NuxtPicture
        format="avif"
        :alt="metadata.author.name"
        :img-attrs="{ class: 'navigation__image' }"
        legacy-format="png"
        src="/images/author/Muhammad-Rehan-Saeed/Logo-192x192.png"
        width="50"
        sizes="50px"
        height="50" />
    </u-link-button>
    <div class="navigation__items-left">
      <u-link-button class="navigation__item" to="/" :aria-current="blogPage"
        >Blog</u-link-button
      >
      <u-link-button
        class="navigation__item"
        to="/portfolio/"
        :aria-current="portfolioPage"
        >Portfolio</u-link-button
      >
      <u-link-button
        class="navigation__item"
        to="/about/"
        :aria-current="aboutPage"
        >About</u-link-button
      >
    </div>
    <div class="navigation__items-right">
      <u-search-button class="navigation__search" />
      <u-theme-button class="navigation__toggle-theme" />
      <u-install-button class="navigation__install" />
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from "vue";

defineOptions({ name: "u-navigation" });
const metadata = useAppConfig().site;
const route = useRoute();
const blogPage = computed(() => getIsCurrentPage("/"));
const portfolioPage = computed(() => getIsCurrentPage("/portfolio/"));
const aboutPage = computed(() => getIsCurrentPage("/about/"));

const getIsCurrentPage = (path: string) => {
  return route.path === path ? "page" : undefined;
};
</script>

<style lang="scss">
@use "~/assets/style/abstracts/avatar";
@use "~/assets/style/abstracts/breakpoints";

@scope (.navigation) to (:scope .navigation) {
  :scope {
    display: grid;
    align-items: center;
    gap: var(--global-space-fluid-5);
    grid-template-columns: auto 1fr auto;
    grid-template-rows: auto auto;
    grid-template-areas:
      "image left right"
      ". . right";

    font-size: var(--global-font-size-3);
    padding: var(--global-space-fluid-5);
    visibility: hidden;
  }

  :scope .navigation__image-container {
    @include avatar.frame(
      var(--global-border-width-2),
      var(--global-title-color),
      100%
    );

    grid-area: image;

    inline-size: 2.5rem;
    block-size: 2.5rem;
    line-height: 0;
    visibility: visible;
    will-change: auto;
  }

  .navigation__items-left {
    grid-area: left;

    display: grid;
    gap: var(--global-space-fluid-5);
    grid-template-columns: repeat(3, auto);
    justify-content: start;
  }

  .navigation__items-right {
    grid-area: right;

    display: grid;
    gap: var(--global-space-fluid-5);

    padding-block-start: var(--global-space-fluid-4);
    padding-inline-end: var(--global-space-fluid-4);
  }

  .navigation__item {
    visibility: visible;
  }

  .navigation__item[aria-current="page"] {
    color: var(--global-accent-color);
  }

  .navigation__search,
  .navigation__toggle-theme,
  .navigation__install {
    visibility: visible;
  }

  @include breakpoints.respond-below(sm) {
    :scope {
      grid-template-columns: auto minmax(0, 1fr);
      grid-template-areas:
        "image left"
        ". right";
    }

    .navigation__items-left {
      display: flex;
      flex-wrap: wrap;
      gap: var(--global-space-fluid-3);
    }

    .navigation__items-right {
      grid-auto-flow: column;
      grid-auto-columns: max-content;
      justify-content: end;

      padding: 0;
    }
  }

  @include breakpoints.respond-above(xl) {
    :scope {
      grid-template-areas:
        "image . right"
        "left . right";
      gap: var(--global-space-fluid-3);

      margin-block-end: -9.5rem;
    }

    .navigation__items-left {
      gap: var(--global-space-fluid-3);
      grid-template-columns: auto;
    }

    .navigation__items-right {
      align-self: start;
      gap: var(--global-space-fluid-4);

      padding-block-start: initial;
      padding-inline-end: initial;
    }
  }

  @media print {
    :scope {
      display: none;
    }
  }
}
</style>
