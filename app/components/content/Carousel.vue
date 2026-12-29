<template>
  <section
    class="carousel post__overflow-content"
    :class="{
      'carousel--interactive': isInteractive,
      'carousel--view-timeline': useViewTimeline,
    }"
    aria-label="Image gallery">
    <div class="carousel__viewport">
      <ol
        :id="trackId"
        ref="track"
        class="carousel__track"
        :class="{
          'carousel__track--pointer-scrolling': isPointerScrolling,
          'carousel__track--dragging': isDragging,
        }"
        aria-label="Gallery images"
        tabindex="0"
        @scroll.passive="schedulePosition">
        <slot />
      </ol>
    </div>
    <u-carousel-pagination
      v-if="isInteractive"
      class="carousel__pagination"
      :count="count"
      :current-index="currentIndex"
      :controls="trackId"
      @select="navigateToImage" />
    <p class="carousel__position" aria-live="polite" aria-atomic="true">
      <template v-if="isInteractive"
        >Image {{ currentIndex + 1 }} of {{ count }}</template
      >
      <template v-else>{{ count }} images</template>
    </p>
  </section>
</template>

<script setup lang="ts">
import { usePreferredReducedMotion } from "@vueuse/core";
import { onBeforeUnmount, onMounted, ref, useId, useTemplateRef } from "vue";

const props = defineProps<{
  /** Number of consecutive image slides in this article gallery. */
  count: number;
}>();
const trackId = `image-gallery-${useId()}`;
const track = useTemplateRef<HTMLOListElement>("track");
const preferredMotion = usePreferredReducedMotion();
const currentIndex = ref(0);
const isInteractive = ref(false);
const isPointerScrolling = ref(false);
const isDragging = ref(false);
const useViewTimeline = ref(false);
let frame = 0;
let settleFrame = 0;
let previousStep = 0;
let navigationTarget: number | undefined;
let resizeObserver: ResizeObserver | undefined;
let drag: { id: number; x: number; y: number; left: number } | undefined;
let suppressClick = false;

const slideStep = () => {
  const first = track.value?.firstElementChild;
  const second = first?.nextElementSibling;
  return first instanceof HTMLElement && second instanceof HTMLElement
    ? second.getBoundingClientRect().left - first.getBoundingClientRect().left
    : 0;
};

const updatePosition = () => {
  const step = slideStep();
  if (!track.value || step <= 0) {
    return;
  }
  // A resize can emit scroll before ResizeObserver restores the selected slide.
  if (previousStep && Math.abs(step - previousStep) > 0.01 && !drag) {
    navigateToImage(navigationTarget ?? currentIndex.value, true);
  }
  previousStep = step;
  const position = track.value.scrollLeft / step;
  currentIndex.value = Math.max(
    0,
    Math.min(props.count - 1, Math.round(position)),
  );
};

const schedulePosition = () => {
  if (!frame) {
    frame = requestAnimationFrame(() => {
      frame = 0;
      updatePosition();
    });
  }
};

const navigateToImage = (requestedIndex: number, instant = false) => {
  const index = Math.max(0, Math.min(props.count - 1, requestedIndex));
  if (!track.value) {
    return;
  }
  const left = Math.min(
    index * slideStep(),
    track.value.scrollWidth - track.value.clientWidth,
  );
  if (Math.abs(track.value.scrollLeft - left) <= 1) {
    navigationTarget = undefined;
    return;
  }
  navigationTarget = index;
  track.value.scrollTo({
    left,
    behavior:
      instant || preferredMotion.value === "reduce" ? "instant" : "smooth",
  });
};

const settlePosition = () => {
  if (!drag && !settleFrame) {
    updatePosition();
    navigateToImage(navigationTarget ?? currentIndex.value);
    // Restoring native snapping earlier jumps to a slide during pointerup.
    if (navigationTarget === undefined || preferredMotion.value === "reduce") {
      isPointerScrolling.value = false;
    }
  }
};

const interruptNavigation = () => {
  navigationTarget = undefined;
};

const onKeydown = (event: KeyboardEvent) => {
  if (
    event.target !== track.value ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  ) {
    return;
  }
  const destinations: Record<string, number> = {
    ArrowLeft: currentIndex.value - 1,
    ArrowRight: currentIndex.value + 1,
    Home: 0,
    End: props.count - 1,
  };
  const destination = destinations[event.key];
  if (destination !== undefined) {
    event.preventDefault();
    navigateToImage(destination);
  }
};

const onFocus = (event: FocusEvent) => {
  if (drag || !(event.target instanceof Element) || !track.value) {
    return;
  }
  const slide = event.target.closest(".carousel__slide");
  const index = Array.from(track.value.children).findIndex(
    (child) => child === slide,
  );
  if (index >= 0) {
    navigateToImage(index, true);
  }
};

const startDrag = (event: PointerEvent) => {
  suppressClick = false;
  if (
    event.isPrimary &&
    event.button === 0 &&
    track.value &&
    event.target instanceof Element &&
    !event.target.closest("button, a:not(:has(img))") &&
    (event.pointerType !== "mouse" || event.target.closest("img"))
  ) {
    interruptNavigation();
    cancelAnimationFrame(settleFrame);
    settleFrame = 0;
    track.value.scrollTo({
      left: track.value.scrollLeft,
      behavior: "instant",
    });
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: track.value.scrollLeft,
    };
    isPointerScrolling.value = true;
  }
};

const finishDrag = (event: PointerEvent) => {
  if (!drag || drag.id !== event.pointerId) {
    return;
  }
  // Touch transfers implicit image capture to the rail on first movement.
  if (
    event.type === "lostpointercapture" &&
    track.value?.hasPointerCapture(event.pointerId)
  ) {
    return;
  }
  suppressClick = isDragging.value;
  drag = undefined;
  isDragging.value = false;
  if (track.value?.hasPointerCapture(event.pointerId)) {
    track.value.releasePointerCapture(event.pointerId);
  }
  settleFrame = requestAnimationFrame(() => {
    settleFrame = 0;
    settlePosition();
  });
};

const moveDrag = (event: PointerEvent) => {
  if (!drag || drag.id !== event.pointerId || !track.value) {
    return;
  }
  if (event.buttons !== 1) {
    finishDrag(event);
    return;
  }
  const distance = event.clientX - drag.x;
  if (!isDragging.value) {
    if (
      Math.abs(distance) < 8 ||
      Math.abs(distance) < Math.abs(event.clientY - drag.y)
    ) {
      return;
    }
    isDragging.value = true;
    track.value.setPointerCapture(event.pointerId);
  }
  event.preventDefault();
  track.value.scrollTo({
    left: drag.left - distance,
    behavior: "instant",
  });
  updatePosition();
};

const preventDraggedClick = (event: MouseEvent) => {
  if (suppressClick && event.detail > 0) {
    event.preventDefault();
    event.stopPropagation();
  }
  suppressClick = false;
};

const preventImageDrag = (event: DragEvent) => {
  if (
    event.target instanceof Element &&
    event.target.closest("img, a:has(img)")
  ) {
    event.preventDefault();
  }
};

const pointerHandlers = [
  ["pointerdown", startDrag],
  ["pointermove", moveDrag],
  ["pointerup", finishDrag],
  ["pointercancel", finishDrag],
  ["lostpointercapture", finishDrag],
] as const;

onMounted(() => {
  useViewTimeline.value =
    CSS.supports("animation-timeline", "view(x)") &&
    CSS.supports("width", "calc(1px * sibling-count())") &&
    CSS.supports("opacity", "abs(-1)") &&
    "registerProperty" in CSS;
  for (const [event, handler] of pointerHandlers) {
    track.value?.addEventListener(event, handler);
  }
  track.value?.addEventListener("dragstart", preventImageDrag);
  track.value?.addEventListener("click", preventDraggedClick, true);
  track.value?.addEventListener("keydown", onKeydown);
  track.value?.addEventListener("focusin", onFocus);
  track.value?.addEventListener("scrollend", settlePosition);
  track.value?.addEventListener("wheel", interruptNavigation, {
    passive: true,
  });
  updatePosition();
  resizeObserver = new ResizeObserver(() => {
    if (!drag) {
      navigateToImage(navigationTarget ?? currentIndex.value, true);
      updatePosition();
    }
  });
  if (track.value) {
    resizeObserver.observe(track.value);
  }
  isInteractive.value = true;
});

onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  cancelAnimationFrame(settleFrame);
  resizeObserver?.disconnect();
  for (const [event, handler] of pointerHandlers) {
    track.value?.removeEventListener(event, handler);
  }
  track.value?.removeEventListener("dragstart", preventImageDrag);
  track.value?.removeEventListener("click", preventDraggedClick, true);
  track.value?.removeEventListener("keydown", onKeydown);
  track.value?.removeEventListener("focusin", onFocus);
  track.value?.removeEventListener("scrollend", settlePosition);
  track.value?.removeEventListener("wheel", interruptNavigation);
});
</script>

<style lang="scss">
@use "~/assets/style/abstracts/button-lift";
@use "~/assets/style/abstracts/visually-hidden";

.carousel {
  container-type: inline-size;
  margin-block: var(--global-space-fixed-5);
}

.carousel__viewport {
  --carousel-slide-size: calc(100cqi + (2 * var(--global-space-fluid-6)));
  --carousel-arrow-inset: max(
    var(--global-space-fixed-3),
    calc((100% - var(--carousel-slide-size)) / 2 + var(--global-space-fixed-3))
  );

  position: relative;
  isolation: isolate;
  inline-size: 100vw;
  margin-inline: calc(50% - 50vw);
}

.carousel__track {
  position: relative;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: var(--carousel-slide-size);
  align-items: start;
  gap: var(--global-space-fixed-3);
  overflow-x: auto;
  overscroll-behavior-inline: contain;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  list-style: none;
  margin: 0;
  padding-block: var(--global-space-fixed-2);
  padding-inline: calc((100vw - var(--carousel-slide-size)) / 2);

  &::-webkit-scrollbar {
    display: none;
  }

  &:focus-visible {
    outline: 2px solid var(--global-accent-color);
    outline-offset: -2px;
  }
}

.carousel__track .prose-image__image {
  cursor: grab;
}

.carousel--interactive .carousel__track {
  scroll-snap-type: none;
  touch-action: pan-y pinch-zoom;
}

.carousel__track--dragging {
  user-select: none;

  .prose-image__image {
    cursor: grabbing;
  }
}

.carousel__slide {
  min-inline-size: 0;
  scroll-snap-align: center;
  scroll-snap-stop: always;
  margin: 0;

  > .carousel__media,
  > .carousel__figure,
  > .carousel__figure > .carousel__media {
    margin: 0;
    max-inline-size: none;
  }

  .carousel__caption {
    margin-inline: var(--global-space-fluid-6);
  }
}

.carousel .carousel__slide .carousel__media {
  position: relative;
  inline-size: fit-content;
  max-inline-size: 100%;
  min-inline-size: 0;
  margin-inline: auto;
}

.carousel .carousel__slide .prose-image {
  inline-size: 100%;
  margin-inline: 0;
}

.carousel .carousel__pagination {
  padding-inline: var(--global-space-fixed-3);
}

.carousel__position {
  @include visually-hidden.visually-hidden();
}

@property --carousel-view-distance {
  syntax: "<number>";
  inherits: true;
  initial-value: 0;
}

@media (prefers-reduced-motion: no-preference) and (forced-colors: none) {
  .carousel--view-timeline .carousel__slide {
    --carousel-view-amount: min(1, abs(var(--carousel-view-distance)));
    --carousel-view-direction: clamp(-1, var(--carousel-view-distance), 1);
    --prose-image-opacity: calc(1 - var(--carousel-view-amount) * 0.55);
    --prose-image-transform: translateX(
        calc(
          9% *
            (
              var(--carousel-view-distance) + var(--carousel-view-direction) *
                max(0, abs(var(--carousel-view-distance)) - 1)
            )
        )
      )
      scale(calc(1 - var(--carousel-view-amount) * 0.18));

    // Cover the whole gallery, including distant slides whose translations
    // keep the gaps between scaled images constant.
    animation: carousel-view-distance 1ms linear both;
    animation-timeline: view(
      x
        calc(
          (100% + var(--carousel-slide-size)) / 2 - sibling-count() *
            (var(--carousel-slide-size) + var(--global-space-fixed-3))
        )
    );
  }
}

@keyframes carousel-view-distance {
  from {
    --carousel-view-distance: calc(-1 * sibling-count());
  }
  to {
    --carousel-view-distance: sibling-count();
  }
}

// Font Awesome Free solid arrow-right (CC BY 4.0, Fonticons, Inc.).
// The SVG is a separate image document and cannot inherit the button's colour.
@function carousel-arrow($fill, $flip: "") {
  @return url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 448 512'%3E%3Cpath fill='#{$fill}' transform='#{$flip}' d='m190.5 66.9l22.2-22.2c9.4-9.4 24.6-9.4 33.9 0L441 239c9.4 9.4 9.4 24.6 0 33.9L246.6 467.3c-9.4 9.4-24.6 9.4-33.9 0l-22.2-22.2c-9.5-9.5-9.3-25 .4-34.3L311.4 296H24c-13.3 0-24-10.7-24-24v-32c0-13.3 10.7-24 24-24h287.4L190.9 101.2c-9.8-9.3-10-24.8-.4-34.3'/%3E%3C/svg%3E");
}

$flip-arrow: "translate(448) scale(-1 1)";
$arrow-hover-fill: "hsl(264,82%25,50%25)";

@supports selector(::scroll-button(inline-end)) {
  .carousel {
    --carousel-arrow-background: rgb(0 0 0 / 65%);
    --carousel-arrow-accent: var(--global-accent-color);
    --carousel-arrow-pressed-previous: #{carousel-arrow("white", $flip-arrow)};
    --carousel-arrow-pressed-next: #{carousel-arrow("white")};
  }

  [data-theme="dark"] .carousel {
    --carousel-arrow-accent: var(--global-alternate-accent-color);
    --carousel-arrow-pressed-previous: #{carousel-arrow(
        "hsl(206,64%25,16%25)",
        $flip-arrow
      )};
    --carousel-arrow-pressed-next: #{carousel-arrow("hsl(206,64%25,16%25)")};
  }

  .carousel--interactive
    .carousel__track:not(.carousel__track--pointer-scrolling) {
    scroll-snap-type: x mandatory;
  }

  .carousel--interactive .carousel__track::scroll-button(*) {
    position: absolute;
    inset-block-start: 50%;
    z-index: 1;
    translate: 0 -50%;
    inline-size: 44px;
    block-size: 44px;
    border: 0;
    border-radius: 50%;
    background: var(--carousel-arrow-background) var(--carousel-arrow-icon)
      center / auto 1em no-repeat;
    font: inherit;
    font-size: var(--global-font-size-2);
    cursor: pointer;
  }

  .carousel--interactive .carousel__track::scroll-button(inline-start) {
    --carousel-arrow-icon: #{carousel-arrow("white", $flip-arrow)};

    inset-inline-start: var(--carousel-arrow-inset);
    content: " " / "Previous image";
  }

  .carousel--interactive .carousel__track::scroll-button(inline-end) {
    --carousel-arrow-icon: #{carousel-arrow("white")};

    inset-inline-end: var(--carousel-arrow-inset);
    content: " " / "Next image";
  }

  @media (forced-colors: none) {
    .carousel--interactive .carousel__track::scroll-button(*):hover,
    .carousel--interactive .carousel__track::scroll-button(*):focus-visible {
      background-color: #fff;
    }

    .carousel--interactive .carousel__track::scroll-button(inline-start):hover,
    .carousel--interactive
      .carousel__track::scroll-button(inline-start):focus-visible {
      --carousel-arrow-icon: #{carousel-arrow($arrow-hover-fill, $flip-arrow)};
    }

    .carousel--interactive .carousel__track::scroll-button(inline-end):hover,
    .carousel--interactive
      .carousel__track::scroll-button(inline-end):focus-visible {
      --carousel-arrow-icon: #{carousel-arrow($arrow-hover-fill)};
    }

    .carousel--interactive .carousel__track::scroll-button(*):active {
      background-color: var(--global-accent-color);
    }

    .carousel--interactive
      .carousel__track::scroll-button(inline-start):active {
      --carousel-arrow-icon: var(--carousel-arrow-pressed-previous);
    }

    .carousel--interactive .carousel__track::scroll-button(inline-end):active {
      --carousel-arrow-icon: var(--carousel-arrow-pressed-next);
    }
  }

  .carousel--interactive .carousel__track::scroll-button(*):focus-visible {
    outline: var(--global-border-width-2) solid var(--carousel-arrow-accent);
    outline-offset: calc(var(--global-focus-outline-offset) * -2);
  }

  .carousel--interactive .carousel__track::scroll-button(*):disabled,
  .carousel--interactive .carousel__track--pointer-scrolling::scroll-button(*) {
    visibility: hidden;
  }

  @media (hover: hover) and (pointer: fine) {
    .carousel--interactive .carousel__track::scroll-button(*) {
      opacity: 0;
      pointer-events: none;
    }

    .carousel:is(:hover, :focus-within) .carousel__track::scroll-button(*),
    .carousel__track::scroll-button(*):focus-visible {
      opacity: 1;
      pointer-events: auto;
    }
  }

  @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none) {
    .carousel--interactive .carousel__track::scroll-button(*) {
      @include button-lift.button-lift();

      transition:
        opacity var(--carousel-arrow-opacity-duration, var(--global-duration-1))
          var(--ease-in-out-cubic),
        transform var(--global-duration-1) var(--ease-in-out-cubic);
    }

    .carousel:focus-within {
      --carousel-arrow-opacity-duration: 0s;
    }
  }

  @media (prefers-reduced-transparency: reduce) {
    .carousel {
      --carousel-arrow-background: #000;
    }
  }

  @media (forced-colors: active) {
    .carousel--interactive .carousel__track::scroll-button(*) {
      border: 1px solid ButtonText;
      background: ButtonFace;
      color: ButtonText;
      forced-color-adjust: none;
    }

    .carousel--interactive .carousel__track::scroll-button(inline-start) {
      content: "\2190" / "Previous image";
    }

    .carousel--interactive .carousel__track::scroll-button(inline-end) {
      content: "\2192" / "Next image";
    }

    .carousel--interactive .carousel__track::scroll-button(*):hover,
    .carousel--interactive .carousel__track::scroll-button(*):focus-visible {
      background-color: Highlight;
      color: HighlightText;
      outline-color: Highlight;
    }

    .carousel--interactive .carousel__track::scroll-button(*):active {
      background-color: ButtonText;
      color: ButtonFace;
    }
  }
}

@media (forced-colors: active) {
  .carousel__track:focus-visible {
    outline-color: Highlight;
  }
}
</style>
