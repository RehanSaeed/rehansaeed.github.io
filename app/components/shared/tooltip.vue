<template>
  <slot :trigger="trigger" />
  <Teleport :to="teleportTarget">
    <div
      v-if="open"
      :id="id"
      ref="bubble"
      class="tooltip"
      :class="{ 'tooltip--pointer': pointerAnchored }"
      role="tooltip"
      popover="manual"
      :data-placement="side"
      :data-preferred-placement="placement"
      :data-positioned="positioned"
      @pointerenter="onBubbleEnter"
      @pointerleave="onBubbleLeave">
      {{ text }}
      <span ref="arrowElement" class="tooltip__arrow" aria-hidden="true" />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
type Placement = "top" | "right" | "bottom" | "left";

const hoverOpenDelayMs = 300;
const closeDelayMs = 120;

const props = withDefaults(
  defineProps<{
    /** Text displayed in the tooltip. */ text: string;
    /** Preferred side of the trigger on which to place the tooltip. */ placement?: Placement;
    /** Allow dedicated info controls to open and close the tooltip on click or tap. */
    toggleOnClick?: boolean;
    /** Anchor mouse-hover tooltips at the pointer instead of the trigger's centre. */
    followPointer?: boolean;
    /** Suppress the tooltip while its trigger is unavailable. */
    disabled?: boolean;
    /** Keep the tooltip open while the trigger is pressed, such as while dragging a slider. */
    showWhilePressed?: boolean;
  }>(),
  {
    placement: "top",
    toggleOnClick: false,
    followPointer: false,
    disabled: false,
    showWhilePressed: false,
  },
);
const id = useId();
const mounted = useMounted();
const supportsAnchoredTooltips = useSupported(
  () =>
    import.meta.client &&
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("position-area", "top") &&
    typeof HTMLElement.prototype.showPopover === "function",
);
const bubble = useTemplateRef<HTMLDivElement>("bubble");
const arrowElement = useTemplateRef<HTMLSpanElement>("arrowElement");
const open = ref(false);
const teleportTarget = shallowRef<HTMLElement | string>("body");
const anchor = shallowRef<HTMLElement | null>(null);
const pendingFocus = shallowRef<HTMLElement | null>(null);
const pointerAnchored = ref(false);
const positioned = ref(false);
const side = ref<Placement>(props.placement);
let pointerPosition = { x: 0, y: 0 };
let hovered = false;
let focused = false;
let bubbleHovered = false;
const pressed = ref(false);
const openDelay = ref(0);
const { start: startOpening, stop: stopOpening } = useTimeoutFn(
  () => {
    if (props.text && !props.disabled) {
      open.value = true;
    }
  },
  openDelay,
  { immediate: false },
);
const { start: startClosing, stop: stopClosing } = useTimeoutFn(
  () => {
    if (!hovered && !focused && !bubbleHovered && !pressed.value) {
      dismiss();
    }
  },
  closeDelayMs,
  { immediate: false },
);

const clearTimer = () => {
  stopOpening();
  stopClosing();
};

const dismiss = () => {
  clearTimer();
  pendingFocus.value = null;
  open.value = false;
};

watch(
  [bubble, anchor],
  ([element, reference], _previous, onCleanup) => {
    if (!element || !reference) {
      return;
    }

    positioned.value = false;
    element.showPopover({ source: reference });
    const observer = new IntersectionObserver(([entry]) => {
      if (entry && !entry.isIntersecting) {
        dismiss();
      }
    });
    observer.observe(reference);
    let frame = 0;
    let shiftX = 0;
    let shiftY = 0;
    const update = () => {
      const arrow = arrowElement.value;
      if (!arrow) {
        return;
      }
      const target = reference.getBoundingClientRect();
      if (pointerAnchored.value && (shiftX || shiftY)) {
        element.style.translate = "";
        shiftX = 0;
        shiftY = 0;
      } else if (!pointerAnchored.value) {
        element.style.left = "";
        element.style.top = "";
      }
      let bounds = element.getBoundingClientRect();
      if (pointerAnchored.value) {
        const left = Math.max(
          8,
          Math.min(
            pointerPosition.x - bounds.width / 2,
            innerWidth - bounds.width - 8,
          ),
        );
        const above = pointerPosition.y - bounds.height - 12 >= 8;
        const top = above
          ? pointerPosition.y - bounds.height - 12
          : pointerPosition.y + 12;
        element.style.left = `${left}px`;
        element.style.top = `${top}px`;
        side.value = above ? "top" : "bottom";
        bounds = element.getBoundingClientRect();
      } else {
        const left = bounds.left - shiftX;
        const right = bounds.right - shiftX;
        const top = bounds.top - shiftY;
        const bottom = bounds.bottom - shiftY;
        let x = Math.max(8 - left, Math.min(0, innerWidth - 8 - right));
        let y = Math.max(8 - top, Math.min(0, innerHeight - 8 - bottom));
        const spaces = {
          top: target.top - bottom,
          bottom: top - target.bottom,
          left: target.left - right,
          right: left - target.right,
        };
        const closestSide = (
          Object.keys(spaces) as (keyof typeof spaces)[]
        ).reduce((best, candidate) =>
          spaces[candidate] > spaces[best] ? candidate : best,
        );
        if (closestSide === "top") {
          y = Math.max(8 - top, Math.min(y, target.top - 12 - bottom));
        } else if (closestSide === "bottom") {
          y = Math.min(
            innerHeight - 8 - bottom,
            Math.max(y, target.bottom + 12 - top),
          );
        } else if (closestSide === "left") {
          x = Math.max(8 - left, Math.min(x, target.left - 12 - right));
        } else {
          x = Math.min(
            innerWidth - 8 - right,
            Math.max(x, target.right + 12 - left),
          );
        }
        if (x !== shiftX || y !== shiftY) {
          shiftX = x;
          shiftY = y;
          element.style.translate = `${x}px ${y}px`;
          bounds = element.getBoundingClientRect();
        }
        side.value =
          bounds.bottom <= target.top
            ? "top"
            : bounds.top >= target.bottom
              ? "bottom"
              : bounds.right <= target.left
                ? "left"
                : "right";
      }
      const horizontal = side.value === "top" || side.value === "bottom";
      const center = pointerAnchored.value
        ? pointerPosition.x
        : horizontal
          ? target.left + target.width / 2
          : target.top + target.height / 2;
      const start = horizontal ? bounds.left : bounds.top;
      const length = horizontal ? bounds.width : bounds.height;
      const border = horizontal ? element.clientLeft : element.clientTop;
      const coordinate = Math.max(
        8,
        Math.min(center - start - border - 5, length - 18),
      );
      arrow.style.left = horizontal ? `${coordinate}px` : "";
      arrow.style.top = horizontal ? "" : `${coordinate}px`;
      positioned.value =
        pointerAnchored.value || CSS.supports("position-area", "top");
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    onCleanup(() => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      element.style.translate = "";
      positioned.value = false;
    });
  },
  { flush: "post" },
);

const scheduleShow = (delay = 0) => {
  clearTimer();
  if (props.disabled || !supportsAnchoredTooltips.value) {
    return;
  }
  openDelay.value = delay;
  startOpening();
};

const showAnchor = (target: HTMLElement, delay = 0) => {
  pendingFocus.value = null;
  anchor.value = target;
  teleportTarget.value = anchor.value.closest("dialog") ?? "body";
  scheduleShow(delay);
};

const show = (event: Event, delay = 0) => {
  if (event.currentTarget instanceof HTMLElement) {
    showAnchor(event.currentTarget, delay);
  }
};

useIntersectionObserver(pendingFocus, (entries) => {
  const target = pendingFocus.value;
  if (
    target &&
    focused &&
    document.activeElement === target &&
    entries.some((entry) => entry.target === target && entry.isIntersecting)
  ) {
    showAnchor(target);
  }
});

watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) {
      dismiss();
    } else if (anchor.value && (hovered || focused || pressed.value)) {
      scheduleShow(focused || pressed.value ? 0 : hoverOpenDelayMs);
    }
  },
);

const scheduleHide = () => {
  if (hovered || focused || bubbleHovered || pressed.value) {
    return;
  }
  clearTimer();
  startClosing();
};

const onPointerMove = (event: PointerEvent) => {
  if (!props.followPointer || event.pointerType !== "mouse") {
    return;
  }
  pointerPosition = { x: event.clientX, y: event.clientY };
  pointerAnchored.value = true;
};

const onPointerEnter = (event: PointerEvent) => {
  if (event.pointerType === "touch") {
    return;
  }
  onPointerMove(event);
  hovered = true;
  show(event, hoverOpenDelayMs);
};

const onPointerLeave = () => {
  hovered = false;
  scheduleHide();
};

const onPointerDown = (event: PointerEvent) => {
  if (props.toggleOnClick) {
    return;
  }
  if (props.showWhilePressed) {
    pressed.value = true;
    show(event);
    return;
  }
  focused = false;
  dismiss();
};

const onPointerRelease = () => {
  pressed.value = false;
  scheduleHide();
};

useEventListener(
  () => (pressed.value ? document : undefined),
  ["pointerup", "pointercancel"],
  onPointerRelease,
  true,
);

const onClick = (event: MouseEvent) => {
  if (props.showWhilePressed && !props.toggleOnClick) {
    return;
  }
  if (!props.toggleOnClick || open.value) {
    dismiss();
    return;
  }
  focused = true;
  show(event);
};

const onFocus = (event: FocusEvent) => {
  const target = event.currentTarget;
  if (!(target instanceof HTMLElement) || !target.matches(":focus-visible")) {
    return;
  }
  pointerAnchored.value = false;
  const dialog = target.closest("dialog:modal");
  // Native modal autofocus enters from outside; subsequent keyboard focus stays inside.
  if (
    dialog &&
    (!(event.relatedTarget instanceof Node) ||
      !dialog.contains(event.relatedTarget))
  ) {
    return;
  }
  focused = true;
  const bounds = target.getBoundingClientRect();
  if (
    bounds.bottom <= 0 ||
    bounds.top >= innerHeight ||
    bounds.right <= 0 ||
    bounds.left >= innerWidth
  ) {
    pendingFocus.value = target;
  } else {
    show(event);
  }
};

const onBlur = () => {
  focused = false;
  pendingFocus.value = null;
  scheduleHide();
};

const onBubbleEnter = () => {
  bubbleHovered = true;
  clearTimer();
};

const onBubbleLeave = () => {
  bubbleHovered = false;
  scheduleHide();
};

const trigger = computed(() => ({
  title:
    mounted.value &&
    !supportsAnchoredTooltips.value &&
    !props.disabled &&
    props.text
      ? props.text
      : undefined,
  "aria-describedby": open.value ? id : undefined,
  "aria-expanded": props.toggleOnClick ? open.value : undefined,
  onPointerenter: onPointerEnter,
  onPointerleave: onPointerLeave,
  onPointermove: props.followPointer ? onPointerMove : undefined,
  onPointerdown: onPointerDown,
  onFocus,
  onBlur,
  onClick,
}));

const onEscape = (event: KeyboardEvent) => {
  if (event.key !== "Escape") {
    return;
  }
  // Escape on a focused trigger only dismisses its tooltip; the handled event
  // tells containers such as dialogs not to close. Escape from any other
  // control dismisses a hover tooltip without being consumed.
  if (event.target instanceof Node && anchor.value?.contains(event.target)) {
    event.preventDefault();
  }
  dismiss();
};

useEventListener(
  () => (open.value ? document : undefined),
  "keydown",
  onEscape,
  true,
);
watch(open, (visible) => {
  if (!visible) {
    bubbleHovered = false;
  }
});
</script>

<style lang="scss">
@position-try --tooltip-top-start {
  position-area: top;
  justify-self: start;
}

@position-try --tooltip-top-end {
  position-area: top;
  justify-self: end;
}

@position-try --tooltip-bottom-start {
  position-area: bottom;
  justify-self: start;
}

@position-try --tooltip-bottom-end {
  position-area: bottom;
  justify-self: end;
}

@position-try --tooltip-left-start {
  position-area: left;
  align-self: start;
}

@position-try --tooltip-left-end {
  position-area: left;
  align-self: end;
}

@position-try --tooltip-right-start {
  position-area: right;
  align-self: start;
}

@position-try --tooltip-right-end {
  position-area: right;
  align-self: end;
}

.tooltip {
  position: fixed;
  inset: auto;
  margin: var(--global-space-fixed-3);
  position-area: top;
  position-try-fallbacks:
    bottom, --tooltip-bottom-start, --tooltip-bottom-end, left,
    --tooltip-left-start, --tooltip-left-end, right, --tooltip-right-start,
    --tooltip-right-end, --tooltip-top-start, --tooltip-top-end;
  padding: var(--global-space-fixed-2) var(--global-space-fixed-3);
  box-sizing: border-box;
  inline-size: max-content;
  max-inline-size: min(22rem, calc(100vw - 2 * var(--global-space-fixed-3)));
  max-block-size: calc(100vh - 16px);
  overflow: visible;
  border: var(--global-border-width-2) solid
    var(--tooltip-border-color, var(--global-accent-color));
  border-radius: var(--global-border-radius-1);
  corner-shape: squircle;
  background: var(--tooltip-background, var(--global-background-color));
  color: var(--tooltip-color, var(--global-body-color));
  box-shadow: var(--global-shadow-2);
  font-family: var(--global-font-family-sans-serif);
  font-size: var(--global-font-size-1);
  font-weight: var(--global-font-weight-normal);
  line-height: var(--global-line-height-2);
  text-align: start;
  overflow-wrap: anywhere;

  &[data-positioned="false"] {
    visibility: hidden;
  }

  .tooltip__arrow {
    position: absolute;
    inline-size: 10px;
    block-size: 10px;
    border: inherit;
    border-top: 0;
    border-left: 0;
    background: inherit;
  }

  &[data-placement="top"] .tooltip__arrow {
    bottom: -7px;
    transform: rotate(45deg);
  }

  &[data-placement="bottom"] .tooltip__arrow {
    top: -7px;
    transform: rotate(225deg);
  }

  &[data-placement="left"] .tooltip__arrow {
    right: -7px;
    transform: rotate(-45deg);
  }

  &[data-placement="right"] .tooltip__arrow {
    left: -7px;
    transform: rotate(135deg);
  }
  &[data-preferred-placement="bottom"] {
    position-area: bottom;
    position-try-fallbacks:
      top, --tooltip-top-start, --tooltip-top-end, left, --tooltip-left-start,
      --tooltip-left-end, right, --tooltip-right-start, --tooltip-right-end,
      --tooltip-bottom-start, --tooltip-bottom-end;
  }

  &[data-preferred-placement="left"] {
    position-area: left;
    position-try-fallbacks:
      right, --tooltip-right-start, --tooltip-right-end, top,
      --tooltip-top-start, --tooltip-top-end, bottom, --tooltip-bottom-start,
      --tooltip-bottom-end, --tooltip-left-start, --tooltip-left-end;
  }

  &[data-preferred-placement="right"] {
    position-area: right;
    position-try-fallbacks:
      left, --tooltip-left-start, --tooltip-left-end, top, --tooltip-top-start,
      --tooltip-top-end, bottom, --tooltip-bottom-start, --tooltip-bottom-end,
      --tooltip-right-start, --tooltip-right-end;
  }

  &.tooltip--pointer {
    position-area: none;
    position-try-fallbacks: none;
    margin: 0;
  }
}

@media print {
  .tooltip {
    display: none;
  }
}
</style>
