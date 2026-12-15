<template>
  <UiContentToc
    class="contents-navigator"
    aria-label="Contents"
    title="Contents"
    :links="links"
    :ui="tocUi"
    color="neutral"
    highlight
    highlight-color="primary"
    highlight-variant="circuit"
    default-open />
</template>

<script setup lang="ts">
import type { ContentTocLink } from "@nuxt/ui";

defineProps<{
  /** Nested links to the article's headings. */
  links: ContentTocLink[];
}>();

const tocUi = {
  root: "tw:static tw:mx-0 tw:px-0 tw:max-h-none tw:bg-transparent tw:backdrop-blur-none",
  container: "tw:p-0 tw:border-0",
  trigger: "tw:lg:sr-only",
  list: "contents-navigator__list",
  listWithChildren: "contents-navigator__list",
  item: "contents-navigator__item",
  itemWithChildren: "contents-navigator__item",
  link: "contents-navigator__link",
  indicatorLine: "contents-navigator__line",
  indicatorActive: "contents-navigator__active",
};
</script>

<style lang="scss">
.contents-navigator {
  --contents-navigator-font-size: 0.875rem;
  --contents-navigator-line-height: 1.25rem;
  --contents-navigator-row-padding: 0.25rem;
  --ui-text-muted: var(--global-body-color);
  --ui-text-highlighted: var(--global-title-color);
  --ui-primary: var(--global-link-color);
  --ui-border: var(--global-placeholder-color);
}

.contents-navigator__list {
  list-style: none;
  margin-block: 0;
}

.contents-navigator__list .contents-navigator__item {
  margin-block: 0;
}

.contents-navigator__link,
.contents-navigator__link:visited {
  color: var(--global-body-color);
  font-size: var(--contents-navigator-font-size);
  line-height: var(--contents-navigator-line-height);
  padding-block: var(--contents-navigator-row-padding);
  text-decoration: none;
}

.contents-navigator__link:hover,
.contents-navigator__link:focus-visible {
  color: var(--global-link-color);
}

@media (forced-colors: active) {
  .contents-navigator {
    --ui-text-muted: CanvasText;
    --ui-text-highlighted: CanvasText;
    --ui-primary: Highlight;
    --ui-border: CanvasText;
  }

  .contents-navigator__line {
    background-color: CanvasText;
    forced-color-adjust: none;
  }

  .contents-navigator__active {
    background-color: Highlight;
    forced-color-adjust: none;
  }
}
</style>
