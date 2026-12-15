<template>
  <nav
    ref="tableOfContents"
    class="table-of-contents"
    :class="{ 'table-of-contents--adaptive': Object.keys(backgrounds).length }"
    aria-label="Contents"
    @pointerover="moveIndicator"
    @pointerdown="pressPointerLink"
    @pointerleave="resetPointer"
    @focusin="moveIndicator"
    @focusout="resetFocus">
    <p class="table-of-contents__title">Contents</p>
    <div class="table-of-contents__content">
      <TableOfContentsList :links="links" />
    </div>
    <svg
      class="table-of-contents__circuit"
      :height="circuitHeight"
      aria-hidden="true"
      focusable="false">
      <path class="table-of-contents__track" :d="circuitPath" />
      <path
        ref="marker"
        class="table-of-contents__marker"
        :class="{ 'table-of-contents__marker--visible': markerVisible }"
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
const pressedLink = ref("");
const backgroundTransform = ref("");
const backgrounds = shallowRef<
  Record<string, { bounds: string; path: string }>
>({});
const TableOfContentsList = defineComponent({
  props: {
    /** Links at this level of the contents hierarchy. */
    links: {
      type: Array as PropType<TocLink[]>,
      required: true,
    },
  },
  setup(listProps) {
    const renderList = (links: TocLink[], depth = 0): VNode =>
      h(
        "ul",
        { class: "table-of-contents__list" },
        links.map((link) =>
          h("li", { class: "table-of-contents__item", key: link.id }, [
            h(
              "a",
              {
                class: {
                  "table-of-contents__link": true,
                  "table-of-contents__link--pressed":
                    pressedLink.value === link.id,
                },
                href: `#${link.id}`,
                onKeydown: pressKeyboardLink,
                "aria-current":
                  activeHeading.value === link.id ? "location" : undefined,
              },
              [
                h(
                  "svg",
                  {
                    class: [
                      "table-of-contents__link-background",
                      `table-of-contents__link-background--depth-${depth}`,
                    ],
                    viewBox: backgrounds.value[link.id]?.bounds,
                    preserveAspectRatio: "none",
                    "aria-hidden": "true",
                    focusable: "false",
                  },
                  [
                    h("path", {
                      d: backgrounds.value[link.id]?.path,
                      transform: backgroundTransform.value,
                    }),
                  ],
                ),
                h("span", { class: "table-of-contents__link-text" }, link.text),
              ],
            ),
            link.children?.length ? renderList(link.children, depth + 1) : null,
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
  x: number;
}

interface CircuitPoint {
  x: number;
  y: number;
}

interface CircuitSegment {
  start: CircuitPoint;
  end: CircuitPoint;
  control?: CircuitPoint;
}

const measureRows = (
  links: HTMLElement[],
  rootRect: DOMRect,
  halfStroke: number,
  rtl: boolean,
): CircuitRow[] => {
  const firstBounds = links[0]!.getBoundingClientRect();
  const firstStart = rtl
    ? rootRect.right - firstBounds.right
    : firstBounds.left - rootRect.left;
  return links.map((link) => {
    const bounds = link.getBoundingClientRect();
    const start = rtl
      ? rootRect.right - bounds.right
      : bounds.left - rootRect.left;
    return {
      link,
      id: link.getAttribute("href")?.slice(1) ?? "",
      top: bounds.top - rootRect.top,
      bottom: bounds.bottom - rootRect.top,
      x: halfStroke + start - firstStart,
    };
  });
};

const circuitPoints = (rows: CircuitRow[], bend: number): CircuitPoint[] => {
  const points = [{ x: rows[0]!.x, y: rows[0]!.top }];
  for (const [index, row] of rows.entries()) {
    if (index && rows[index - 1]!.x !== row.x) {
      points.push({
        x: row.x,
        y: row.top + Math.min(bend, (row.bottom - row.top) / 2),
      });
    }
    const next = rows[index + 1];
    points.push({
      x: row.x,
      y:
        row.bottom -
        (next && next.x !== row.x
          ? Math.min(bend, (row.bottom - row.top) / 2)
          : 0),
    });
  }
  return points;
};

const createCircuit = (points: CircuitPoint[], radius: number) => {
  let path = `M ${points[0]!.x} ${points[0]!.y}`;
  let cursor = points[0]!;
  const segments: CircuitSegment[] = [];
  const lineTo = (end: CircuitPoint) => {
    path += ` L ${end.x} ${end.y}`;
    segments.push({ start: cursor, end });
    cursor = end;
  };
  const curveTo = (control: CircuitPoint, end: CircuitPoint) => {
    path += ` Q ${control.x} ${control.y} ${end.x} ${end.y}`;
    segments.push({ start: cursor, control, end });
    cursor = end;
  };
  for (let index = 1; index < points.length - 1; index++) {
    const previous = points[index - 1]!;
    const point = points[index]!;
    const next = points[index + 1]!;
    const before = Math.hypot(point.x - previous.x, point.y - previous.y);
    const after = Math.hypot(next.x - point.x, next.y - point.y);
    const distance = Math.min(radius, before / 2, after / 2);
    if (!distance) {
      lineTo(point);
      continue;
    }
    lineTo({
      x: point.x + ((previous.x - point.x) * distance) / before,
      y: point.y + ((previous.y - point.y) * distance) / before,
    });
    curveTo(point, {
      x: point.x + ((next.x - point.x) * distance) / after,
      y: point.y + ((next.y - point.y) * distance) / after,
    });
  }
  lineTo(points.at(-1)!);
  return { path, segments };
};

const circuitXAt = (segments: CircuitSegment[], y: number): number => {
  const segment = segments.find((item) => item.end.y >= y) ?? segments.at(-1)!;
  const { start, end, control } = segment;
  if (!control) {
    const progress = end.y === start.y ? 0 : (y - start.y) / (end.y - start.y);
    return start.x + (end.x - start.x) * progress;
  }
  let low = 0;
  let high = 1;
  for (let index = 0; index < 16; index++) {
    const middle = (low + high) / 2;
    const inverse = 1 - middle;
    const pointY =
      inverse * inverse * start.y +
      2 * inverse * middle * control.y +
      middle * middle * end.y;
    if (pointY < y) {
      low = middle;
    } else {
      high = middle;
    }
  }
  const progress = (low + high) / 2;
  const inverse = 1 - progress;
  return (
    inverse * inverse * start.x +
    2 * inverse * progress * control.x +
    progress * progress * end.x
  );
};

const createBackgrounds = (
  rows: CircuitRow[],
  segments: CircuitSegment[],
  rootRect: DOMRect,
  halfStroke: number,
  radius: number,
  rtl: boolean,
) =>
  Object.fromEntries(
    rows.map((row) => {
      const bounds = row.link.getBoundingClientRect();
      const extension = row.x - halfStroke;
      const corner = Math.min(radius, (row.bottom - row.top) / 2);
      const xAt = (y: number) => circuitXAt(segments, y);
      const topX = xAt(row.top);
      const bottomX = xAt(row.bottom);
      let path = `M ${topX + corner} ${row.top} L ${rootRect.width} ${row.top} L ${rootRect.width} ${row.bottom} L ${bottomX + corner} ${row.bottom}`;
      path += ` Q ${bottomX} ${row.bottom} ${xAt(row.bottom - corner)} ${row.bottom - corner}`;
      for (let y = row.bottom - corner - 2; y > row.top + corner; y -= 2) {
        path += ` L ${xAt(y)} ${y}`;
      }
      path += ` L ${xAt(row.top + corner)} ${row.top + corner} Q ${topX} ${row.top} ${topX + corner} ${row.top} Z`;
      return [
        row.id,
        {
          bounds: `${bounds.left - rootRect.left - (rtl ? 0 : extension)} ${row.top} ${bounds.width + extension} ${bounds.height}`,
          path,
        },
      ];
    }),
  );

const tableOfContents = useTemplateRef<HTMLElement>("tableOfContents");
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
let pressedBy: "pointer" | "keyboard" | undefined;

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
  const root = tableOfContents.value;
  if (!root) {
    return;
  }
  const links = [
    ...root.querySelectorAll<HTMLElement>(".table-of-contents__link"),
  ];
  if (!links.length) {
    return;
  }
  const rootRect = root.getBoundingClientRect();
  const rem = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );
  const track = root.querySelector<SVGPathElement>(
    ".table-of-contents__track",
  )!;
  const halfStroke = Number.parseFloat(getComputedStyle(track).strokeWidth) / 2;
  const rtl = getComputedStyle(root).direction === "rtl";
  const gap =
    Number.parseFloat(
      getComputedStyle(root).getPropertyValue("--table-of-contents-gap"),
    ) + halfStroke;
  const bend = rem * 0.375;
  const radius = Number.parseFloat(
    getComputedStyle(links[0]!).borderTopLeftRadius,
  );
  const nextRows = measureRows(links, rootRect, halfStroke, rtl);
  const { path, segments } = createCircuit(
    circuitPoints(nextRows, bend),
    radius,
  );
  backgrounds.value = createBackgrounds(
    nextRows,
    segments,
    rootRect,
    halfStroke,
    radius,
    rtl,
  );
  backgroundTransform.value = rtl
    ? `translate(${rootRect.width} 0) scale(-1 1) translate(${gap} 0)`
    : `translate(${gap} 0)`;
  rows.value = nextRows;
  circuitHeight.value = root.clientHeight;
  circuitPath.value = path;
  await nextTick();
  animateToLink(pointerLink ?? focusedLink ?? currentHeadingLink(), true);
};

const scheduleCircuit = () => {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => void updateCircuit());
};

const refreshLinks = async () => {
  await nextTick();
  const root = tableOfContents.value;
  if (!root) {
    return;
  }
  observedLinks.value = [
    ...root.querySelectorAll<HTMLElement>(".table-of-contents__link"),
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

useResizeObserver(tableOfContents, () => void refreshLinks());
useResizeObserver(observedLinks, scheduleCircuit);
useEventListener("scroll", updateActiveHeading, { passive: true });
useEventListener("pointerup", () => {
  releaseLink("pointer");
});
useEventListener("pointercancel", () => {
  releaseLink("pointer");
});
useEventListener("keyup", (event) => {
  if (event.key === "Enter") {
    releaseLink("keyboard");
  }
});
useEventListener("blur", () => {
  pressedLink.value = "";
  pressedBy = undefined;
});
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
      ? event.target.closest<HTMLElement>(".table-of-contents__link")
      : null;
  return element && tableOfContents.value?.contains(element)
    ? element
    : undefined;
};

const releaseLink = (input: "pointer" | "keyboard") => {
  if (pressedBy === input) {
    pressedLink.value = "";
    pressedBy = undefined;
  }
};

const pressPointerLink = (event: PointerEvent) => {
  if (event.button !== 0) {
    return;
  }
  const link = eventLink(event);
  pressedLink.value = link?.getAttribute("href")?.slice(1) ?? "";
  pressedBy = link ? "pointer" : undefined;
};

const pressKeyboardLink = (event: KeyboardEvent) => {
  if (event.key !== "Enter") {
    return;
  }
  const link = eventLink(event);
  pressedLink.value = link?.getAttribute("href")?.slice(1) ?? "";
  pressedBy = link ? "keyboard" : undefined;
};

const moveIndicator = (event: PointerEvent | FocusEvent) => {
  if (event instanceof PointerEvent && event.pointerType === "touch") {
    return;
  }
  const link = eventLink(event);
  if (!link) {
    if (event instanceof PointerEvent) {
      pointerLink = undefined;
      animateToLink(focusedLink ?? currentHeadingLink());
    }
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
  releaseLink("keyboard");
  focusedLink =
    event.relatedTarget instanceof Element
      ? (event.relatedTarget.closest<HTMLElement>(".table-of-contents__link") ??
        undefined)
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
.table-of-contents {
  --table-of-contents-gap: var(--global-border-width-3);
  --table-of-contents-highlight: var(--global-link-color);
  --table-of-contents-indent: calc(var(--global-space-fixed-4) * 0.875);
  --table-of-contents-text-padding: 14px;
  --table-of-contents-track: var(--global-placeholder-color);

  margin-block-end: var(--global-space-fixed-5);
  position: relative;
}

.table-of-contents__title {
  color: var(--global-title-color);
  font-weight: var(--global-font-weight-semi-bold);
  margin-block: 0 var(--global-space-fixed-2);
}

.table-of-contents__content {
  padding-inline-start: calc(
    var(--global-border-width-3) + var(--table-of-contents-gap)
  );
}

.table-of-contents__circuit {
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

.table-of-contents__track,
.table-of-contents__marker {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: var(--global-border-width-3);
}

.table-of-contents__track {
  stroke: var(--table-of-contents-track);
}

.table-of-contents__marker {
  opacity: 0;
  stroke: var(--table-of-contents-highlight);
}

.table-of-contents__marker--visible {
  opacity: 1;
}

.table-of-contents__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.table-of-contents__list .table-of-contents__list {
  padding-inline-start: var(--table-of-contents-indent);
}

.table-of-contents__list .table-of-contents__item {
  margin-block: 0;
}

.table-of-contents__link,
.table-of-contents__link:visited {
  border-radius: var(--global-border-radius-1);
  color: var(--global-body-color);
  corner-shape: squircle;
  display: block;
  font-size: var(--global-font-size-1);
  isolation: isolate;
  line-height: var(--global-line-height-2);
  padding-block: var(--global-space-fixed-1);
  padding-inline: var(--table-of-contents-text-padding)
    var(--global-space-fixed-2);
  position: relative;
  text-decoration: none;
  transition: opacity var(--global-duration-1) var(--ease-in-out-cubic);
}

.table-of-contents__link-background {
  block-size: 100%;
  border-radius: inherit;
  corner-shape: inherit;
  fill: transparent;
  inline-size: 100%;
  inset-block-start: 0;
  inset-inline-start: 0;
  max-inline-size: none;
  overflow: hidden;
  pointer-events: none;
  position: absolute;
  z-index: -1;
}

@for $depth from 1 through 5 {
  .table-of-contents__link-background--depth-#{$depth} {
    inline-size: calc(100% + #{$depth} * var(--table-of-contents-indent));
    inset-inline-start: calc(-#{$depth} * var(--table-of-contents-indent));
  }
}

.table-of-contents__link-text {
  display: block;
  overflow-wrap: anywhere;
}

.table-of-contents__link:hover,
.table-of-contents__link:focus-visible {
  background-color: var(--global-border-color);
  color: var(--global-link-color);
  opacity: 1;
}

.table-of-contents__link:focus-visible {
  outline: var(--global-border-width-2) solid var(--global-accent-color);
  outline-offset: var(--global-focus-outline-offset);
}

.table-of-contents:not(.table-of-contents--adaptive)
  .table-of-contents__link:active,
.table-of-contents__link.table-of-contents__link--pressed {
  background-color: var(--global-accent-color);
  color: var(--global-content-background-color);
}

@media (forced-colors: none) {
  .table-of-contents--adaptive
    .table-of-contents__link:is(
      :hover,
      :focus-visible,
      .table-of-contents__link--pressed
    ) {
    background-color: transparent;
  }

  .table-of-contents--adaptive
    .table-of-contents__link:is(:hover, :focus-visible)
    .table-of-contents__link-background {
    fill: var(--global-border-color);
  }

  .table-of-contents--adaptive
    .table-of-contents__link.table-of-contents__link--pressed
    .table-of-contents__link-background {
    fill: var(--global-accent-color);
  }

  .table-of-contents--adaptive
    .table-of-contents__link.table-of-contents__link--pressed
    .table-of-contents__link-text {
    background-color: var(--global-accent-color);
  }
}

@media (forced-colors: active) {
  .table-of-contents {
    --table-of-contents-highlight: Highlight;
    --table-of-contents-track: CanvasText;
  }

  .table-of-contents__track,
  .table-of-contents__marker {
    forced-color-adjust: none;
  }

  .table-of-contents__link-text {
    background-color: inherit;
    forced-color-adjust: none;
  }

  .table-of-contents__link:hover,
  .table-of-contents__link:focus-visible {
    background-color: Highlight;
    color: HighlightText;
  }

  .table-of-contents:not(.table-of-contents--adaptive)
    .table-of-contents__link:active,
  .table-of-contents__link.table-of-contents__link--pressed {
    background-color: CanvasText;
    color: Canvas;
    forced-color-adjust: none;
    outline: var(--global-border-width-2) dashed CanvasText;
    outline-offset: var(--global-focus-outline-offset);
  }
}
</style>
