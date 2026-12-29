<template>
  <slot :trigger="trigger" />
  <Teleport :to="teleportTarget">
    <div
      v-if="open"
      :id="id"
      ref="bubble"
      class="tooltip"
      role="tooltip"
      popover="manual"
      :data-placement="side"
      :data-positioned="isPositioned"
      @pointerenter="onBubbleEnter"
      @pointerleave="onBubbleLeave">
      {{ text }}
      <span ref="arrowElement" class="tooltip__arrow" aria-hidden="true" />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import {
  arrow,
  autoUpdate,
  flip,
  getOverflowAncestors,
  hide,
  limitShift,
  offset,
  shift,
  useFloating,
} from "@floating-ui/vue";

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
const bubble = useTemplateRef<HTMLDivElement>("bubble");
const arrowElement = useTemplateRef<HTMLSpanElement>("arrowElement");
const open = ref(false);
const teleportTarget = shallowRef<HTMLElement | string>("body");
const anchor = shallowRef<HTMLElement | null>(null);
const pendingFocus = shallowRef<HTMLElement | null>(null);
const pointerAnchored = ref(false);
let pointerPosition = { x: 0, y: 0 };
const floatingAnchor = computed(() => {
  const element = anchor.value;
  return props.followPointer && pointerAnchored.value && element
    ? {
        contextElement: element,
        getBoundingClientRect: () =>
          new DOMRect(pointerPosition.x, pointerPosition.y, 0, 0),
      }
    : element;
});
const {
  floatingStyles,
  placement: side,
  middlewareData,
  isPositioned,
} = useFloating(floatingAnchor, bubble, {
  open,
  placement: computed(() => props.placement),
  strategy: "fixed",
  middleware: [
    offset(12),
    shift({ padding: 8, limiter: limitShift() }),
    flip({ padding: 8, fallbackAxisSideDirection: "start" }),
    arrow({ element: arrowElement, padding: 8 }),
    hide(({ elements }) => {
      const reference =
        elements.reference instanceof Element
          ? elements.reference
          : elements.reference.contextElement;
      if (!(reference instanceof Element)) {
        return {};
      }
      const topLayer = reference.closest(":modal, :popover-open");
      // Top-layer ancestors escape page clipping, but their inner scrollers do not.
      return topLayer
        ? {
            boundary: getOverflowAncestors(reference).filter(
              (ancestor): ancestor is Element =>
                ancestor instanceof Element && topLayer.contains(ancestor),
            ),
          }
        : {};
    }),
  ],
  whileElementsMounted(reference, floating, update) {
    // Keep the top layer inside a modal's non-inert subtree.
    floating.showPopover();
    return autoUpdate(reference, floating, update, { animationFrame: true });
  },
});
watchEffect(() => {
  if (bubble.value) {
    Object.assign(bubble.value.style, floatingStyles.value);
  }
  if (!arrowElement.value) {
    return;
  }
  const coordinates = middlewareData.value.arrow;
  arrowElement.value.style.left =
    coordinates?.x == null ? "" : `${coordinates.x}px`;
  arrowElement.value.style.top =
    coordinates?.y == null ? "" : `${coordinates.y}px`;
});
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

const scheduleShow = (delay = 0) => {
  clearTimer();
  if (props.disabled) {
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

watch(
  () => middlewareData.value.hide?.referenceHidden,
  (hidden) => {
    if (hidden) {
      dismiss();
    }
  },
);
</script>

<style lang="scss">
.tooltip {
  position: fixed;
  inset: auto;
  margin: 0;
  padding: var(--global-space-fixed-2) var(--global-space-fixed-3);
  inline-size: max-content;
  max-inline-size: min(22rem, calc(100vw - 16px));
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
}

@media print {
  .tooltip {
    display: none;
  }
}
</style>
