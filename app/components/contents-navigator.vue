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
    default-open
    @pointerover="moveIndicator"
    @pointerleave="resetPointer"
    @focusin="moveIndicator"
    @focusout="resetFocus">
    <template #top>
      <p class="contents-navigator__title">Contents</p>
    </template>
  </UiContentToc>
</template>

<script setup lang="ts">
import { usePreferredReducedMotion } from "@vueuse/core";
import type { ContentTocLink } from "@nuxt/ui";

defineProps<{
  /** Nested links to the article's headings. */
  links: ContentTocLink[];
}>();

const tocUi = {
  root: "tw:static tw:mx-0 tw:px-0 tw:max-h-none tw:bg-transparent tw:backdrop-blur-none",
  container: "tw:p-0 tw:border-0",
  trigger: "contents-navigator__trigger",
  content: "contents-navigator__content",
  list: "contents-navigator__list",
  listWithChildren: "contents-navigator__list",
  item: "contents-navigator__item",
  itemWithChildren: "contents-navigator__item",
  link: "contents-navigator__link",
  indicatorLine: "contents-navigator__line",
  indicatorActive: "contents-navigator__active",
};

const reducedMotion = usePreferredReducedMotion();
let indicatorAnimation: Animation | undefined;
let animatedLine: Element | undefined;
let animatedLink: Element | undefined;

const animateToLink = (link: Element) => {
  if (animatedLink === link) {
    return;
  }
  const content = link.closest(".contents-navigator__content");
  const line = content?.querySelector(".contents-navigator__line");
  if (!line || !line.parentElement) {
    return;
  }

  const previousPosition =
    animatedLine === line && indicatorAnimation
      ? getComputedStyle(line, "::after").top
      : getComputedStyle(line.parentElement).getPropertyValue(
          "--indicator-position",
        ) || "0px";
  const position =
    link.getBoundingClientRect().top -
    line.parentElement.getBoundingClientRect().top;
  const styles = getComputedStyle(line);
  indicatorAnimation?.cancel();
  indicatorAnimation = line.animate(
    [
      { top: previousPosition, opacity: 1 },
      { top: `${position}px`, opacity: 1 },
    ],
    {
      pseudoElement: "::after",
      duration:
        reducedMotion.value === "reduce"
          ? 0
          : Number.parseFloat(styles.getPropertyValue("--global-duration-3")),
      easing: styles.getPropertyValue("--ease-out-cubic").trim(),
      fill: "forwards",
    },
  );
  animatedLine = line;
  animatedLink = link;
};

const moveIndicator = (event: PointerEvent | FocusEvent) => {
  if (event instanceof PointerEvent && event.pointerType === "touch") {
    return;
  }
  if (event.target instanceof Element) {
    const link = event.target.closest(".contents-navigator__link");
    if (link) {
      animateToLink(link);
    }
  }
};

const resetIndicator = () => {
  indicatorAnimation?.cancel();
  indicatorAnimation = undefined;
  animatedLine = undefined;
  animatedLink = undefined;
};

const resetPointer = (event: PointerEvent) => {
  const focused =
    event.currentTarget instanceof Element
      ? event.currentTarget.querySelector(
          ".contents-navigator__link:focus-visible",
        )
      : null;
  if (focused) {
    animateToLink(focused);
  } else {
    resetIndicator();
  }
};

const resetFocus = (event: FocusEvent) => {
  if (
    !(event.currentTarget instanceof Element) ||
    (event.relatedTarget instanceof Node &&
      event.currentTarget.contains(event.relatedTarget))
  ) {
    return;
  }
  const hovered = event.currentTarget.querySelector(
    ".contents-navigator__link:hover",
  );
  if (hovered) {
    animateToLink(hovered);
  } else {
    resetIndicator();
  }
};

onBeforeUnmount(resetIndicator);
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

  margin-block-end: var(--global-space-fixed-5);
  max-block-size: none;
  overflow: visible;
}

.contents-navigator__title {
  color: var(--global-title-color);
  font-weight: 600;
  margin-block: 0 var(--global-space-fixed-2);
}

.contents-navigator__trigger {
  display: none;
}

.contents-navigator__content {
  overflow: visible;
}

.contents-navigator__line::after {
  background-color: var(--ui-primary);
  block-size: 1.75rem;
  content: "";
  inset-inline: 0;
  opacity: 0;
  position: absolute;
}

.contents-navigator:has(
    .contents-navigator__link:hover,
    .contents-navigator__link:focus-visible
  )
  .contents-navigator__active {
  visibility: hidden;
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
  border-radius: var(--global-border-radius-1);
  color: var(--global-body-color);
  corner-shape: squircle;
  font-size: var(--contents-navigator-font-size);
  line-height: var(--contents-navigator-line-height);
  padding-block: var(--contents-navigator-row-padding);
  padding-inline: var(--global-space-fixed-2);
  text-decoration: none;
}

.contents-navigator__link:hover,
.contents-navigator__link:focus-visible {
  background-color: color-mix(
    in srgb,
    var(--global-body-color) 7%,
    transparent
  );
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

  .contents-navigator__line::after {
    background-color: Highlight;
    forced-color-adjust: none;
  }
}
</style>
