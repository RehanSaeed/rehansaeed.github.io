<template>
  <Transition
    name="dialog"
    :css="useCssTransitions()"
    @enter="open"
    @before-leave="prepareLeave"
    @after-leave="hide">
    <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -- Backdrop clicks supplement the close button and Escape key. -->
    <dialog
      ref="dialog"
      v-show="isDialogVisible()"
      class="dialog"
      :class="{
        'dialog--fullscreen': fullscreen,
        'dialog--instant-close': !animateClose,
      }"
      :aria-labelledby="titleId"
      @cancel.prevent="close"
      @click="onClick"
      @close="onNativeClose">
      <div class="dialog__container">
        <u-heading :id="titleId" level="2" class="dialog__title">{{
          title
        }}</u-heading>
        <form class="dialog__form" method="dialog" @submit.prevent="close">
          <u-tooltip
            v-slot="{ trigger }"
            :text="`Close ${title}`"
            placement="left">
            <u-button
              v-bind="trigger"
              :aria-label="`Close ${title}`"
              class="dialog__close"
              submit>
              <u-icon name="feather:x" />
            </u-button>
          </u-tooltip>
        </form>
        <div class="dialog__content">
          <slot />
        </div>
      </div>
    </dialog>
  </Transition>
</template>

<script setup lang="ts">
import { useEventListener, usePreferredReducedMotion } from "@vueuse/core";
import {
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  useTemplateRef,
  watch,
  type PropType,
} from "vue";

defineOptions({ name: "u-dialogue" });
const emit = defineEmits<{ close: [] }>();
const titleId = useId();
const dialogElement = useTemplateRef<HTMLDialogElement>("dialog");
const supportsNativeTransitions = ref(false);
const preferredMotion = usePreferredReducedMotion();
const originClass = `dialog--origin-${titleId}`;
let originSheet: CSSStyleSheet | undefined;
let closing: CSSTransition | undefined;
const props = defineProps({
  /** Whether closing waits for the dialog's leave animation. */ animateClose: {
    default: true,
    type: Boolean,
  },
  /** Whether the dialog fills the viewport. */ fullscreen: {
    default: false,
    type: Boolean,
  },
  /** Whether the search or dialog is open. */ isOpen: {
    default: false,
    type: Boolean,
  },
  /** Button that opened the dialog, if one is available. */ opener: {
    default: null,
    type: Object as PropType<HTMLElement | null>,
  },
  /** Title displayed for this content. */ title: {
    required: true,
    type: String,
  },
});

const useCssTransitions = () =>
  !supportsNativeTransitions.value && (props.isOpen || props.animateClose);

const isDialogVisible = () => supportsNativeTransitions.value || props.isOpen;

const isTransformTransition = (
  animation: Animation,
): animation is CSSTransition =>
  animation instanceof CSSTransition &&
  animation.transitionProperty === "transform";

const setOrigin = (dialog: HTMLDialogElement) => {
  const button = props.opener?.isConnected
    ? props.opener.getBoundingClientRect()
    : undefined;
  const target = dialog.getBoundingClientRect();
  if (
    !originSheet ||
    !button?.width ||
    !button.height ||
    !target.width ||
    !target.height ||
    preferredMotion.value !== "no-preference"
  ) {
    return false;
  }

  const x = button.left + button.width / 2 - target.left - target.width / 2;
  const y = button.top + button.height / 2 - target.top - target.height / 2;
  const scaleX = Math.min(1, button.width / target.width);
  const scaleY = Math.min(1, button.height / target.height);
  originSheet.replaceSync(
    `.${CSS.escape(originClass)} { --dialog-origin: translate(${x}px, ${y}px) scale(${scaleX}, ${scaleY}); }`,
  );
  return true;
};
const focusAutofocus = (dialog: HTMLDialogElement) => {
  requestAnimationFrame(() => {
    if (dialog.open) {
      dialog
        .querySelector<HTMLElement>("[autofocus]")
        ?.focus({ preventScroll: true });
    }
  });
};
const show = (dialog: HTMLDialogElement) => {
  dialog.classList.remove("dialog--exiting", "dialog--from-opener");
  const prepare =
    preferredMotion.value === "no-preference" && props.opener?.isConnected;
  if (prepare) {
    originSheet?.replaceSync("");
    dialog.classList.add(
      "dialog--preparing",
      "dialog--from-opener",
      originClass,
    );
  }
  dialog.showModal();
  if (prepare) {
    if (setOrigin(dialog)) {
      // Establish the collapsed state before enabling the CSS transition.
      void getComputedStyle(dialog).getPropertyValue("transform");
    } else {
      dialog.classList.remove("dialog--from-opener");
    }
    dialog.classList.remove("dialog--preparing");
  }
  focusAutofocus(dialog);
};
const prepareOriginForExit = (dialog: HTMLDialogElement) => {
  if (
    !props.animateClose ||
    preferredMotion.value !== "no-preference" ||
    !dialog.classList.contains("dialog--from-opener") ||
    !props.opener?.isConnected
  ) {
    return false;
  }

  dialog.getAnimations().find(isTransformTransition)?.finish();
  return setOrigin(dialog);
};
const hideToOpener = (dialog: HTMLDialogElement) => {
  if (!prepareOriginForExit(dialog)) {
    dialog.close();
    return;
  }
  dialog.classList.add("dialog--exiting");
  closing = dialog.getAnimations().find(isTransformTransition);
  if (!closing) {
    dialog.close();
    return;
  }

  const transition = closing;
  const finishClose = () => {
    if (closing === transition) {
      closing = undefined;
      if (!props.isOpen && dialog.open) {
        dialog.close();
      }
    }
  };
  void transition.finished.then(finishClose, finishClose);
};
const prepareLeave = (dialog: Element) => {
  if (
    !supportsNativeTransitions.value &&
    dialog instanceof HTMLDialogElement &&
    !prepareOriginForExit(dialog)
  ) {
    dialog.classList.remove("dialog--from-opener");
  }
};
const syncDialog = () => {
  const dialog = dialogElement.value;
  if (!supportsNativeTransitions.value || !dialog) {
    return;
  }

  if (props.isOpen && !dialog.open) {
    show(dialog);
  } else if (props.isOpen && closing) {
    closing = undefined;
    dialog.classList.remove("dialog--exiting");
    focusAutofocus(dialog);
  } else if (!props.isOpen && dialog.open) {
    hideToOpener(dialog);
  }
};
const open = (dialog: Element) => {
  if (
    !supportsNativeTransitions.value &&
    dialog instanceof HTMLDialogElement &&
    !dialog.open
  ) {
    show(dialog);
  }
};
const hide = (dialog: Element) => {
  if (dialog instanceof HTMLDialogElement && dialog.open) {
    dialog.close();
  }
};
const onNativeClose = (event: Event) => {
  // A queued close event can arrive after the dialog has reopened.
  if (
    event.currentTarget instanceof HTMLDialogElement &&
    !event.currentTarget.open
  ) {
    close();
  }
};
const onClick = (event: MouseEvent) => {
  if (
    !event.defaultPrevented &&
    "pseudoTarget" in event &&
    event.pseudoTarget !== null &&
    typeof event.pseudoTarget === "object" &&
    "type" in event.pseudoTarget &&
    event.pseudoTarget.type === "::backdrop" &&
    "element" in event.pseudoTarget &&
    event.pseudoTarget.element === event.currentTarget
  ) {
    close();
  }
};
// The dialog owns Escape. Content signals that it handled Escape itself, such
// as a focused tooltip trigger, by calling preventDefault(). Preventing the
// default here also stops search inputs clearing instead of closing.
const onEscape = (event: KeyboardEvent) => {
  if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) {
    return;
  }
  event.preventDefault();
  close();
};
useEventListener(dialogElement, "keydown", onEscape);
const close = () => {
  if (props.isOpen) {
    emit("close");
  }
};

onMounted(() => {
  supportsNativeTransitions.value =
    CSS.supports("transition-behavior", "allow-discrete") &&
    CSS.supports("overlay", "auto");
  if (
    Reflect.has(globalThis, "CSSStyleSheet") &&
    Reflect.has(CSSStyleSheet.prototype, "replaceSync") &&
    Reflect.has(document, "adoptedStyleSheets")
  ) {
    // Keep measured values in a per-dialog stylesheet, not an inline style.
    originSheet = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, originSheet];
  }
});
watch([supportsNativeTransitions, () => props.isOpen], syncDialog, {
  flush: "post",
});
watch(preferredMotion, (motion) => {
  if (motion === "reduce") {
    closing = undefined;
    if (!props.isOpen && dialogElement.value?.open) {
      dialogElement.value.close();
    }
  }
});
onBeforeUnmount(() => {
  if (originSheet) {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
      (sheet) => sheet !== originSheet,
    );
  }
});
</script>

<style lang="scss">
.dialog {
  --dialog-enter-offset: clamp(
    var(--global-space-fixed-6),
    8dvb,
    var(--global-space-fixed-7)
  );
  --dialog-opener-enter-transition:
    transform calc(var(--global-duration-2) * 1.75) var(--ease-out-quart),
    opacity calc(var(--global-duration-2) * 0.525) var(--ease-out-quart);
  --dialog-opener-exit-transition:
    transform var(--global-duration-2) var(--ease-in-quart),
    opacity calc(var(--global-duration-2) * 0.3) var(--ease-in-quart)
      calc(var(--global-duration-2) * 0.7);
  --title-bar-height: 0.5rem;

  background: var(--global-content-background-color);
  border: none;
  border-radius: var(--global-border-radius-2);
  corner-shape: squircle;
  color: var(--global-title-color);
  margin: auto;
  overflow: hidden;

  &:before {
    content: "";
    background: linear-gradient(
      to right,
      var(--global-accent-color) 0%,
      var(--global-alternate-accent-color) 100%
    );
    display: block;

    position: absolute;
    inset-inline-start: 0;
    inset-block-start: 0;

    inline-size: 100%;
    block-size: var(--title-bar-height);
  }
}

.dialog--fullscreen {
  inline-size: 90vw;
  block-size: 90dvb;
}

.dialog::backdrop {
  background: hsl(0 0% 0% / 0.2);
  backdrop-filter: blur(var(--global-shadow-1-blur));
}

@media (forced-colors: active) {
  .dialog {
    border: var(--global-border-width-2) solid CanvasText;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .dialog-enter-active {
    transition:
      opacity var(--global-duration-2) var(--ease-out-cubic),
      translate var(--global-duration-2) var(--ease-out-cubic);

    &::backdrop {
      transition: opacity var(--global-duration-2) var(--ease-out-cubic);
    }
  }

  .dialog-leave-active {
    transition:
      opacity var(--global-duration-1) var(--ease-in-cubic),
      translate var(--global-duration-1) var(--ease-in-cubic);

    &::backdrop {
      transition: opacity var(--global-duration-1) var(--ease-out-cubic);
    }
  }

  .dialog-enter-from,
  .dialog-leave-to {
    opacity: 0;
    translate: 0 var(--dialog-enter-offset);

    &::backdrop {
      opacity: 0;
    }
  }

  .dialog--from-opener.dialog-enter-from {
    translate: 0 0;
  }

  .dialog--from-opener.dialog-enter-active {
    transition: var(--dialog-opener-enter-transition);
  }

  .dialog--from-opener.dialog-leave-active {
    transition: var(--dialog-opener-exit-transition);
  }

  .dialog--preparing.dialog--from-opener,
  .dialog--from-opener.dialog-enter-from,
  .dialog--from-opener.dialog-leave-to {
    transform: var(--dialog-origin);
    translate: 0 0;
  }

  .dialog--preparing.dialog--from-opener {
    opacity: 0;
    transition: none;
  }
}

@supports (transition-behavior: allow-discrete) and (overlay: auto) {
  @media (prefers-reduced-motion: no-preference) {
    .dialog {
      opacity: 0;
      translate: 0 var(--dialog-enter-offset);
      transition:
        opacity var(--global-duration-1) var(--ease-in-cubic),
        translate var(--global-duration-1) var(--ease-in-cubic),
        display var(--global-duration-1) allow-discrete,
        overlay var(--global-duration-1) allow-discrete;
    }

    .dialog[open] {
      opacity: 1;
      translate: 0 0;
      transition:
        opacity var(--global-duration-2) var(--ease-out-cubic),
        translate var(--global-duration-2) var(--ease-out-cubic),
        display var(--global-duration-2) allow-discrete,
        overlay var(--global-duration-2) allow-discrete;
    }

    .dialog::backdrop {
      opacity: 0;
      transition: opacity var(--global-duration-1) var(--ease-out-cubic);
    }

    .dialog[open]::backdrop {
      opacity: 1;
      transition-duration: var(--global-duration-2);
    }

    .dialog--instant-close,
    .dialog--instant-close::backdrop {
      transition: none;
    }

    .dialog--from-opener[open] {
      transform: none;
      translate: 0 0;
      transition: var(--dialog-opener-enter-transition);
    }

    .dialog--preparing.dialog--from-opener[open],
    .dialog--exiting.dialog--from-opener[open] {
      opacity: 0;
      transform: var(--dialog-origin);
    }

    .dialog--preparing.dialog--from-opener[open] {
      transition: none;
    }

    .dialog--exiting.dialog--from-opener[open] {
      transition: var(--dialog-opener-exit-transition);
    }

    .dialog--exiting.dialog--from-opener[open]::backdrop {
      opacity: 0;
      transition-duration: var(--global-duration-2);
    }

    .dialog--exiting.dialog--from-opener:not([open]),
    .dialog--exiting.dialog--from-opener:not([open])::backdrop {
      transition: none;
    }

    @starting-style {
      .dialog[open] {
        opacity: 0;
        translate: 0 var(--dialog-enter-offset);
      }

      .dialog[open]::backdrop {
        opacity: 0;
      }

      .dialog--from-opener[open] {
        translate: 0 0;
      }
    }
  }
}

.dialog__container {
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-rows: auto 1fr;
  grid-template-areas:
    "title close"
    "content content";
  padding: var(--global-space-fluid-5);
  margin-block-start: var(--title-bar-height);

  block-size: calc(100% - var(--title-bar-height));
  overflow-y: auto; // Remove when browser support is good enough.
  overflow-block: auto;
  overscroll-behavior: contain;
}

.dialog__title {
  grid-area: title;
  margin: 0;
}

.dialog__close {
  grid-area: close;

  font-size: var(--global-font-size-5);
}

.dialog__content {
  grid-area: content;
  padding-block-start: var(--global-space-fluid-5);
}
</style>
