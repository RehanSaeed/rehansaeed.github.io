<template>
  <Transition
    name="dialog"
    :css="!supportsNativeTransitions && (isOpen || animateClose)"
    @enter="open"
    @after-leave="hide">
    <dialog
      ref="dialogElement"
      v-show="supportsNativeTransitions || isOpen"
      class="dialog"
      :class="{
        'dialog--fullscreen': fullscreen,
        'dialog--instant-close': !animateClose || exiting,
        'dialog--from-opener': hasOpener,
      }"
      :aria-labelledby="titleId"
      @cancel.prevent="close"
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
import { usePreferredReducedMotion } from "@vueuse/core";
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch,
  type PropType,
} from "vue";

defineOptions({ name: "u-dialogue" });
const emit = defineEmits<{ close: [] }>();
const titleId = useId();
const dialogElement = ref<HTMLDialogElement | null>(null);
const supportsNativeTransitions = ref(false);
const preferredMotion = usePreferredReducedMotion();
const exiting = ref(false);
let animations: Animation[] = [];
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

const hasOpener = computed(() => !!props.opener?.isConnected);
const cancelAnimations = () => {
  for (const animation of animations) {
    animation.cancel();
  }
  animations = [];
  exiting.value = false;
};
const animateFromOpener = (
  dialog: HTMLDialogElement,
  direction: "enter" | "exit",
) => {
  const button = props.opener?.isConnected
    ? props.opener.getBoundingClientRect()
    : undefined;
  const target = dialog.getBoundingClientRect();
  if (
    !button?.width ||
    !button.height ||
    !target.width ||
    !target.height ||
    preferredMotion.value !== "no-preference" ||
    (direction === "exit" && !props.animateClose)
  ) {
    return undefined;
  }

  const style = getComputedStyle(dialog);
  const token = (name: string) => style.getPropertyValue(name).trim();
  const duration = token("--global-duration-2");
  const durationMs =
    Number.parseFloat(duration) * (duration.endsWith("ms") ? 1 : 1000);
  // A near-full-screen dialog only drifts towards its button rather than
  // shrinking from a huge distance and scale.
  const reach = props.fullscreen ? 0.25 : 1;
  const x =
    (button.left + button.width / 2 - target.left - target.width / 2) * reach;
  const y =
    (button.top + button.height / 2 - target.top - target.height / 2) * reach;
  const scaleX = props.fullscreen ? 0.9 : button.width / target.width;
  const scaleY = props.fullscreen ? 0.9 : button.height / target.height;
  const collapsed = `translate(${x}px, ${y}px) scale(${Math.min(scaleX, 1)}, ${Math.min(scaleY, 1)})`;
  const entering = direction === "enter";
  const options: KeyframeAnimationOptions = {
    duration: entering ? durationMs * 1.75 : durationMs,
    easing: token(entering ? "--ease-out-quart" : "--ease-in-quart"),
    fill: "forwards",
  };

  const dialogAnimation = dialog.animate(
    entering
      ? [
          { opacity: 0, transform: collapsed },
          { opacity: 1, offset: 0.3 },
          { opacity: 1, transform: "none" },
        ]
      : [
          { opacity: 1, transform: "none" },
          { opacity: 1, offset: 0.7 },
          { opacity: 0, transform: collapsed },
        ],
    options,
  );
  animations = [dialogAnimation];
  if (!entering) {
    animations.push(
      dialog.animate([{ opacity: 1 }, { opacity: 0 }], {
        ...options,
        easing: "ease-out",
        pseudoElement: "::backdrop",
      }),
    );
  }
  return dialogAnimation;
};
const show = (dialog: HTMLDialogElement) => {
  cancelAnimations();
  const button = props.opener?.isConnected
    ? props.opener.getBoundingClientRect()
    : undefined;
  dialog.showModal();
  requestAnimationFrame(() => {
    if (dialog.open) {
      dialog
        .querySelector<HTMLElement>("[autofocus]")
        ?.focus({ preventScroll: true });
    }
  });
  if (button) {
    animateFromOpener(dialog, "enter");
  }
};
const hideToOpener = (dialog: HTMLDialogElement) => {
  cancelAnimations();
  const animation = animateFromOpener(dialog, "exit");
  if (!animation) {
    dialog.close();
    return;
  }

  // The class disables the native exit transition so it cannot flash the
  // dialog again after this animation has finished.
  exiting.value = true;
  animation.finished
    .then(() => {
      if (!props.isOpen && animations.includes(animation)) {
        dialog.close();
        cancelAnimations();
      }
    })
    .catch(() => undefined);
};
const syncDialog = () => {
  const dialog = dialogElement.value;
  if (!supportsNativeTransitions.value || !dialog) {
    return;
  }

  if (props.isOpen && !dialog.open) {
    show(dialog);
  } else if (props.isOpen && exiting.value) {
    cancelAnimations();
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
const close = () => {
  if (props.isOpen) {
    emit("close");
  }
};

onMounted(() => {
  supportsNativeTransitions.value =
    CSS.supports("transition-behavior", "allow-discrete") &&
    CSS.supports("overlay", "auto");
});
watch([supportsNativeTransitions, () => props.isOpen], syncDialog, {
  flush: "post",
});
watch(preferredMotion, (motion) => {
  if (motion === "reduce") {
    cancelAnimations();
  }
});
onBeforeUnmount(cancelAnimations);
</script>

<style lang="scss">
.dialog {
  --title-bar-height: 0.5rem;

  background: var(--global-content-background-color);
  border: var(--global-border-width-2) solid var(--global-border-color);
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
  border: none;
  border-radius: var(--global-border-radius-2);
  corner-shape: squircle;
  inline-size: 90vw;
  block-size: 90vh;
}

.dialog::backdrop {
  background: hsl(0 0% 0% / 0.2);
  backdrop-filter: blur(3px);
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
      transition: opacity var(--global-duration-2) ease-out;
    }
  }

  .dialog-leave-active {
    transition:
      opacity var(--global-duration-1) var(--ease-in-cubic),
      translate var(--global-duration-1) var(--ease-in-cubic);

    &::backdrop {
      transition: opacity var(--global-duration-1) ease-out;
    }
  }

  .dialog-enter-from,
  .dialog-leave-to {
    opacity: 0;
    translate: 0 clamp(3rem, 8vh, 6rem);

    &::backdrop {
      opacity: 0;
    }
  }

  .dialog--from-opener.dialog-enter-from {
    translate: 0 0;
  }
}

@supports (transition-behavior: allow-discrete) and (overlay: auto) {
  @media (prefers-reduced-motion: no-preference) {
    .dialog {
      opacity: 0;
      translate: 0 clamp(3rem, 8vh, 6rem);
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
      transition: opacity var(--global-duration-1) ease-out;
    }

    .dialog[open]::backdrop {
      opacity: 1;
      transition-duration: var(--global-duration-2);
    }

    .dialog--instant-close,
    .dialog--instant-close::backdrop {
      transition: none;
    }

    @starting-style {
      .dialog[open] {
        opacity: 0;
        translate: 0 clamp(3rem, 8vh, 6rem);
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
