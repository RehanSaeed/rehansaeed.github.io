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
        'dialog--instant-close': !animateClose,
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
let entrance: Animation | undefined;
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
const cancelEntrance = () => {
  entrance?.cancel();
  entrance = undefined;
};
const animateEntrance = (dialog: HTMLDialogElement, button?: DOMRect) => {
  cancelEntrance();
  if (!button || preferredMotion.value !== "no-preference") {
    return;
  }

  const target = dialog.getBoundingClientRect();
  if (!button.width || !button.height || !target.width || !target.height) {
    return;
  }
  const style = getComputedStyle(dialog);
  const duration = style.getPropertyValue("--global-duration-2").trim();
  const durationMs =
    Number.parseFloat(duration) * (duration.endsWith("ms") ? 1 : 1000);
  const x = button.left + button.width / 2 - target.left - target.width / 2;
  const y = button.top + button.height / 2 - target.top - target.height / 2;
  // Start at the button's own size so the dialog visibly morphs out of it.
  const scaleX = Math.min(button.width / target.width, 1);
  const scaleY = Math.min(button.height / target.height, 1);
  entrance = dialog.animate(
    [
      {
        opacity: 0,
        transform: `translate(${x}px, ${y}px) scale(${scaleX}, ${scaleY})`,
      },
      { opacity: 1, offset: 0.3 },
      { opacity: 1, transform: "none" },
    ],
    {
      duration: durationMs * 1.75,
      easing: "cubic-bezier(0.16, 1, 0.3, 1)",
    },
  );
};
const show = (dialog: HTMLDialogElement) => {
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
  animateEntrance(dialog, button);
};
const syncDialog = () => {
  const dialog = dialogElement.value;
  if (!supportsNativeTransitions.value || !dialog) {
    return;
  }

  if (props.isOpen && !dialog.open) {
    show(dialog);
  } else if (!props.isOpen && dialog.open) {
    cancelEntrance();
    dialog.close();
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
watch(
  () => props.isOpen,
  (isOpen) => {
    if (!isOpen) {
      cancelEntrance();
    }
  },
);
watch(preferredMotion, (motion) => {
  if (motion === "reduce") {
    cancelEntrance();
  }
});
onBeforeUnmount(cancelEntrance);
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
