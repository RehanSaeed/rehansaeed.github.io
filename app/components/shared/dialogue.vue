<template>
  <Transition
    name="dialog"
    :css="isOpen || animateClose"
    @enter="open"
    @after-leave="hide">
    <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -- Backdrop clicks supplement the close button and Escape key. -->
    <dialog
      v-show="isOpen"
      class="dialog"
      :class="{ 'dialog--fullscreen': fullscreen }"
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
import { useId } from "vue";

defineOptions({ name: "u-dialogue" });
const emit = defineEmits<{ close: [] }>();
const titleId = useId();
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
  /** Title displayed for this content. */ title: {
    required: true,
    type: String,
  },
});

const open = (dialog: Element) => {
  if (dialog instanceof HTMLDialogElement) {
    dialog.showModal();
  }
};
const hide = (dialog: Element) => {
  if (dialog instanceof HTMLDialogElement) {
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
const close = () => {
  if (props.isOpen) {
    emit("close");
  }
};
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
