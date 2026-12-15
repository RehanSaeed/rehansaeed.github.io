<template>
  <nav
    ref="navigator"
    class="contents-navigator"
    :class="{ 'contents-navigator--adaptive': circuitPath }"
    aria-label="Contents"
    @pointerover="moveIndicator"
    @pointerleave="resetPointer"
    @focusin="moveIndicator"
    @focusout="resetFocus">
    <p class="contents-navigator__title">Contents</p>
    <div class="contents-navigator__content">
      <ContentsList :links="links" />
    </div>
    <svg
      class="contents-navigator__circuit"
      :height="circuitHeight"
      aria-hidden="true"
      focusable="false">
      <path class="contents-navigator__track" :d="circuitPath" />
      <path
        ref="marker"
        class="contents-navigator__marker"
        :class="{ 'contents-navigator__marker--visible': markerVisible }"
        :d="circuitPath" />
    </svg>
  </nav>
</template>

<script setup lang="ts">
import {
  useEventListener,
  usePreferredReducedMotion,
  useResizeObserver,
} from "@vueuse/core";
import type { TocLink } from "@nuxtjs/mdc";

const props = defineProps<{
  /** Nested links to the article's headings. */
  links: TocLink[];
}>();

const activeHeading = ref("");
const ContentsList = defineComponent({
  props: {
    /** Links at this level of the contents hierarchy. */
    links: {
      type: Array as PropType<TocLink[]>,
      required: true,
    },
  },
  setup(listProps) {
    const renderList = (links: TocLink[]): VNode =>
      h(
        "ul",
        { class: "contents-navigator__list" },
        links.map((link) =>
          h("li", { class: "contents-navigator__item", key: link.id }, [
            h(
              "a",
              {
                class: "contents-navigator__link",
                href: `#${link.id}`,
                "aria-current":
                  activeHeading.value === link.id ? "location" : undefined,
              },
              [
                h(
                  "span",
                  { class: "contents-navigator__link-text" },
                  link.text,
                ),
              ],
            ),
            link.children?.length ? renderList(link.children) : null,
          ]),
        ),
      );
    return () => renderList(listProps.links);
  },
});

interface CircuitRow {
  link: HTMLElement;
  id: string;
  top: number;
  bottom: number;
  nested: boolean;
}

const navigator = useTemplateRef<HTMLElement>("navigator");
const marker = useTemplateRef<SVGPathElement>("marker");
const reducedMotion = usePreferredReducedMotion();
const observedLinks = shallowRef<HTMLElement[]>([]);
const rows = shallowRef<CircuitRow[]>([]);
const circuitPath = ref("");
const circuitHeight = ref(0);
const markerVisible = ref(false);
let frame = 0;
let animation: Animation | undefined;
let selectedLink: HTMLElement | undefined;
let pointerLink: HTMLElement | undefined;
let focusedLink: HTMLElement | undefined;

const currentHeadingLink = () =>
  rows.value.find((row) => row.id === activeHeading.value)?.link;

const animateToLink = (link: HTMLElement | undefined, force = false) => {
  if (!link) {
    animation?.cancel();
    animation = undefined;
    selectedLink = undefined;
    markerVisible.value = false;
    return;
  }
  if (!force && selectedLink === link) {
    return;
  }
  const row = rows.value.find((item) => item.link === link);
  const path = marker.value;
  if (!row || !path || !circuitPath.value) {
    return;
  }
  const length = path.getTotalLength();
  const lengthAt = (y: number) => {
    let low = 0;
    let high = length;
    for (let index = 0; index < 20; index++) {
      const middle = (low + high) / 2;
      if (path.getPointAtLength(middle).y < y) {
        low = middle;
      } else {
        high = middle;
      }
    }
    return (low + high) / 2;
  };
  const start = lengthAt(row.top);
  const end = lengthAt(row.bottom);
  const targetOffset = `${-start}px`;
  const targetDash = `${end - start}px ${length}px`;
  const style = getComputedStyle(path);
  const previousOffset = markerVisible.value
    ? style.strokeDashoffset
    : targetOffset;
  const previousDash = markerVisible.value ? style.strokeDasharray : targetDash;
  animation?.cancel();
  animation = path.animate(
    [
      { strokeDashoffset: previousOffset, strokeDasharray: previousDash },
      { strokeDashoffset: targetOffset, strokeDasharray: targetDash },
    ],
    {
      duration:
        reducedMotion.value === "reduce" || force
          ? 0
          : Number.parseFloat(style.getPropertyValue("--global-duration-3")),
      easing: style.getPropertyValue("--ease-out-cubic").trim(),
      fill: "forwards",
    },
  );
  selectedLink = link;
  markerVisible.value = true;
};

const updateCircuit = async () => {
  const root = navigator.value;
  if (!root) {
    return;
  }
  const links = [
    ...root.querySelectorAll<HTMLElement>(".contents-navigator__link"),
  ];
  if (!links.length) {
    return;
  }
  const rootRect = root.getBoundingClientRect();
  const rem = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );
  const x = rem * 0.625 + 0.5;
  const nestedList = root.querySelector<HTMLElement>(
    ".contents-navigator__list .contents-navigator__list",
  );
  const nestedX =
    x +
    (nestedList
      ? Number.parseFloat(getComputedStyle(nestedList).paddingInlineStart)
      : 0);
  const bend = rem * 0.375;
  const nextRows = links.map((link) => {
    const bounds = link.getBoundingClientRect();
    return {
      link,
      id: link.getAttribute("href")?.slice(1) ?? "",
      top: bounds.top - rootRect.top,
      bottom: bounds.bottom - rootRect.top,
      nested: !!link.parentElement?.parentElement?.closest(
        ".contents-navigator__item",
      ),
    };
  });
  const points = [
    { x: nextRows[0]!.nested ? nestedX : x, y: nextRows[0]!.top },
  ];
  for (const [index, row] of nextRows.entries()) {
    const rowX = row.nested ? nestedX : x;
    if (index && nextRows[index - 1]!.nested !== row.nested) {
      points.push({
        x: rowX,
        y: row.top + Math.min(bend, (row.bottom - row.top) / 2),
      });
    }
    const next = nextRows[index + 1];
    points.push({
      x: rowX,
      y:
        row.bottom -
        (next && next.nested !== row.nested
          ? Math.min(bend, (row.bottom - row.top) / 2)
          : 0),
    });
  }
  const radius = Number.parseFloat(
    getComputedStyle(links[0]!).borderTopLeftRadius,
  );
  let d = `M ${points[0]!.x} ${points[0]!.y}`;
  for (let index = 1; index < points.length - 1; index++) {
    const previous = points[index - 1]!;
    const point = points[index]!;
    const next = points[index + 1]!;
    const before = Math.hypot(point.x - previous.x, point.y - previous.y);
    const after = Math.hypot(next.x - point.x, next.y - point.y);
    const distance = Math.min(radius, before / 2, after / 2);
    if (!distance) {
      d += ` L ${point.x} ${point.y}`;
      continue;
    }
    d += ` L ${point.x + ((previous.x - point.x) * distance) / before} ${point.y + ((previous.y - point.y) * distance) / before}`;
    d += ` Q ${point.x} ${point.y} ${point.x + ((next.x - point.x) * distance) / after} ${point.y + ((next.y - point.y) * distance) / after}`;
  }
  const last = points.at(-1)!;
  d += ` L ${last.x} ${last.y}`;
  rows.value = nextRows;
  circuitHeight.value = root.clientHeight;
  circuitPath.value = d;
  await nextTick();
  animateToLink(pointerLink ?? focusedLink ?? currentHeadingLink(), true);
};

const scheduleCircuit = () => {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => void updateCircuit());
};

const refreshLinks = async () => {
  await nextTick();
  const root = navigator.value;
  if (!root) {
    return;
  }
  observedLinks.value = [
    ...root.querySelectorAll<HTMLElement>(".contents-navigator__link"),
  ];
  scheduleCircuit();
  updateActiveHeading();
};

const updateActiveHeading = () => {
  let active = "";
  for (const link of observedLinks.value) {
    const id = link.getAttribute("href")?.slice(1);
    const heading = id ? document.getElementById(id) : null;
    if (heading && heading.getBoundingClientRect().top <= 120) {
      active = id ?? "";
    }
  }
  activeHeading.value = active;
};

useResizeObserver(navigator, () => void refreshLinks());
useResizeObserver(observedLinks, scheduleCircuit);
useEventListener("scroll", updateActiveHeading, { passive: true });
watch(
  () => props.links,
  () => void refreshLinks(),
  { deep: true },
);
watch(activeHeading, () => {
  if (!pointerLink && !focusedLink) {
    animateToLink(currentHeadingLink());
  }
});
onMounted(() => void refreshLinks());

const eventLink = (event: Event) => {
  const element =
    event.target instanceof Element
      ? event.target.closest<HTMLElement>(".contents-navigator__link")
      : null;
  return element && navigator.value?.contains(element) ? element : undefined;
};

const moveIndicator = (event: PointerEvent | FocusEvent) => {
  if (event instanceof PointerEvent && event.pointerType === "touch") {
    return;
  }
  const link = eventLink(event);
  if (!link) {
    return;
  }
  if (event instanceof PointerEvent) {
    pointerLink = link;
  } else {
    focusedLink = link;
  }
  animateToLink(link);
};

const resetPointer = () => {
  pointerLink = undefined;
  animateToLink(focusedLink ?? currentHeadingLink());
};

const resetFocus = (event: FocusEvent) => {
  focusedLink =
    event.relatedTarget instanceof Element
      ? (event.relatedTarget.closest<HTMLElement>(
          ".contents-navigator__link",
        ) ?? undefined)
      : undefined;
  if (!focusedLink) {
    animateToLink(pointerLink ?? currentHeadingLink());
  }
};

onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  animation?.cancel();
});
</script>

<style lang="scss">
.contents-navigator {
  --contents-navigator-highlight: var(--global-link-color);
  --contents-navigator-track: var(--global-placeholder-color);

  margin-block-end: var(--global-space-fixed-5);
  position: relative;
}

.contents-navigator__title {
  color: var(--global-title-color);
  font-weight: var(--global-font-weight-semi-bold);
  margin-block: 0 var(--global-space-fixed-2);
}

.contents-navigator__content {
  overflow: visible;
  padding-inline-start: calc(
    var(--global-space-fixed-4) + var(--global-space-fixed-2)
  );
}

.contents-navigator__circuit {
  inline-size: var(--global-space-fixed-5);
  inset-block-start: 0;
  inset-inline-start: 0;
  overflow: visible;
  pointer-events: none;
  position: absolute;

  &:dir(rtl) {
    transform: scaleX(-1);
  }
}

.contents-navigator__track,
.contents-navigator__marker {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: var(--global-border-width-3);
}

.contents-navigator__track {
  stroke: var(--contents-navigator-track);
}

.contents-navigator__marker {
  opacity: 0;
  stroke: var(--contents-navigator-highlight);
}

.contents-navigator__marker--visible {
  opacity: 1;
}

.contents-navigator__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.contents-navigator__list .contents-navigator__list {
  padding-inline-start: calc(var(--global-space-fixed-4) * 0.875);
}

.contents-navigator__list .contents-navigator__item {
  margin-block: 0;
}

.contents-navigator__link,
.contents-navigator__link:visited {
  border-radius: var(--global-border-radius-1);
  color: var(--global-body-color);
  corner-shape: squircle;
  display: block;
  font-size: var(--global-font-size-1);
  line-height: var(--global-line-height-2);
  padding-block: var(--global-space-fixed-1);
  padding-inline: var(--global-space-fixed-2);
  text-decoration: none;
  transition:
    opacity var(--global-duration-1) var(--ease-in-out-cubic),
    text-decoration-color var(--global-duration-3) var(--ease-in-out-cubic);
}

.contents-navigator__link-text {
  display: block;
  overflow-wrap: anywhere;
}

.contents-navigator__link:hover,
.contents-navigator__link:focus-visible {
  background-color: var(--global-border-color);
  color: var(--global-link-color);
  opacity: 1;
}

.contents-navigator__link:focus-visible {
  outline: var(--global-border-width-2) solid var(--global-accent-color);
  outline-offset: var(--global-focus-outline-offset);
}

.contents-navigator__link:active {
  background-color: var(--global-accent-color);
  color: var(--global-content-background-color);
}

@media (forced-colors: active) {
  .contents-navigator {
    --contents-navigator-highlight: Highlight;
    --contents-navigator-track: CanvasText;
  }

  .contents-navigator__track,
  .contents-navigator__marker {
    forced-color-adjust: none;
  }

  .contents-navigator__link:hover,
  .contents-navigator__link:focus-visible {
    background-color: Highlight;
    color: HighlightText;
  }

  .contents-navigator__link:active {
    background-color: CanvasText;
    color: Canvas;
    forced-color-adjust: none;
    outline: var(--global-border-width-2) dashed CanvasText;
    outline-offset: var(--global-focus-outline-offset);
  }
}
</style>
