<template>
  <component
    class="card"
    :is="tag"
    :class="[
      {
        'card--compact': compact,
        'card--hoverable': hoverable,
        'card--focusable': focusable,
        'card--ticket': ticket,
      },
      shapeClasses,
    ]">
    <slot />
    <span v-if="ticket" class="card__ticket-shadow" aria-hidden="true" />
  </component>
</template>

<script setup lang="ts">
import { useCardShape } from "~/composables/use-card-shape";

defineOptions({ name: "u-card" });
const props = defineProps({
  /** Whether the card uses compact spacing. */ compact: {
    type: Boolean,
  },
  /** Whether the card can receive keyboard focus. */ focusable: {
    type: Boolean,
  },
  /** Whether the card displays its hover treatment. */ hoverable: {
    type: Boolean,
  },
  /** HTML element used for the card. */ tag: {
    default: "section",
    type: String,
  },
  /** Whether to use a ticket-shaped background when supported. */ ticket: {
    type: Boolean,
  },
});
const shape = useCardShape();
const shapeClasses = computed(() =>
  props.ticket && shape.value !== "ticket"
    ? [
        { "card--shape-preview": shape.value !== "ticket-interlocking" },
        `card--shape-${shape.value}`,
      ]
    : [],
);
</script>

<style lang="scss">
@use "~/assets/style/abstracts/type";
@use "~/assets/style/card-shapes";

.card {
  --card-space: var(--global-space-fluid-6);
  --card-ticket-top-depth: 0px;
  --card-ticket-bottom-depth: 0px;

  background-color: var(--global-content-background-color);
  border-radius: var(--global-border-radius-2);
  corner-shape: squircle;
  box-shadow: var(--global-shadow-1);
  padding: var(--card-space);
  transition: translate var(--global-duration-2) var(--ease-in-out-cubic);
  will-change: translate;

  @include type.word-wrap();
}

.card--compact {
  --card-space: calc(var(--global-space-fluid-6) * 0.85);

  font-size: max(16px, 0.85em);
  inline-size: 100%;
  max-inline-size: var(--global-space-card-max-width);
  justify-self: center;
}

.card--hoverable,
.card--focusable {
  position: relative;
}

.card--hoverable:hover,
.card--focusable:focus-within {
  translate: 0 -5px;
}

.card--hoverable::before,
.card--focusable::before {
  content: "";

  position: absolute;
  inset: 0;
  z-index: -1;

  border-radius: inherit;
  corner-shape: inherit;
  box-shadow: var(--global-shadow-3);
  opacity: 0;
  transition: opacity var(--global-duration-2) var(--ease-in-out-cubic);
}

.card--hoverable:hover::before,
.card--focusable:focus-within::before {
  opacity: 1;
}

.card__ticket-shadow {
  display: none;
}

@supports (border-shape: shape(from 0 0, line to 100% 100%, close)) {
  @media (forced-colors: none) {
    .card--ticket {
      --card-ticket-corner: var(--global-border-radius-2);
      --card-ticket-notch: var(--global-space-fixed-3);
      --card-ticket-notch-center: calc(
        100% - var(--card-ticket-corner) - 2 * var(--card-ticket-notch)
      );
      --card-ticket-top-right: arc to 100% var(--card-ticket-corner) of
        var(--card-ticket-corner) cw;
      --card-ticket-top-left: arc to var(--card-ticket-corner) 0 of
        var(--card-ticket-corner) cw;
      --card-ticket-bottom-right: arc to calc(100% - var(--card-ticket-corner))
        calc(100% - var(--card-ticket-bottom-depth)) of
        var(--card-ticket-corner) cw;
      --card-ticket-bottom-left: arc to 0
        calc(100% - var(--card-ticket-corner) - var(--card-ticket-bottom-depth))
        of var(--card-ticket-corner) cw;
      --card-ticket-shape: shape(
        from var(--card-ticket-corner) 0,
        line to 50% var(--card-ticket-top-depth),
        line to calc(100% - var(--card-ticket-corner)) 0,
        var(--card-ticket-top-right),
        vline to
          calc(var(--card-ticket-notch-center) - var(--card-ticket-notch)),
        arc to 100%
          calc(var(--card-ticket-notch-center) + var(--card-ticket-notch)) of
          var(--card-ticket-notch) ccw,
        vline to
          calc(
            100% - var(--card-ticket-corner) - var(--card-ticket-bottom-depth)
          ),
        var(--card-ticket-bottom-right),
        line to 50% 100%,
        line to var(--card-ticket-corner)
          calc(100% - var(--card-ticket-bottom-depth)),
        var(--card-ticket-bottom-left),
        vline to
          calc(var(--card-ticket-notch-center) + var(--card-ticket-notch)),
        arc to 0
          calc(var(--card-ticket-notch-center) - var(--card-ticket-notch)) of
          var(--card-ticket-notch) ccw,
        vline to var(--card-ticket-corner),
        var(--card-ticket-top-left),
        close
      );

      position: relative;
      background: transparent;
      box-shadow: none;
      isolation: isolate;
    }

    .card--ticket::before,
    .card--ticket::after {
      border-shape: var(--card-ticket-shape);
      pointer-events: none;
    }

    .card--ticket::after {
      content: "";

      position: absolute;
      inset: 0;
      z-index: -1;

      background: var(--global-content-background-color);
      box-shadow: var(--global-shadow-1);
    }

    @supports (anchor-scope: --card-ticket-tag) and
      (inset-block-start: anchor(--card-ticket-tag center)) {
      .card--ticket {
        anchor-scope: --card-ticket-tag;
      }

      .card--ticket::before,
      .card--ticket::after {
        content: "";
        position: absolute;
        inset-inline: 0;
        z-index: -1;
        background: var(--global-content-background-color);
        box-shadow: none;
        opacity: 1;
      }

      .card--ticket::before {
        inset-block-start: 0;
        inset-block-end: calc(
          anchor(
              --card-ticket-tag center,
              calc(var(--card-ticket-corner) + 2 * var(--card-ticket-notch))
            ) - var(--global-border-width-1)
        );
        border-shape: shape(
          from var(--card-ticket-corner) 0,
          line to 50% var(--card-ticket-top-depth),
          line to calc(100% - var(--card-ticket-corner)) 0,
          var(--card-ticket-top-right),
          vline to calc(100% - var(--card-ticket-notch)),
          arc to calc(100% - var(--card-ticket-notch)) 100% of
            var(--card-ticket-notch) ccw,
          hline to var(--card-ticket-notch),
          arc to 0 calc(100% - var(--card-ticket-notch)) of
            var(--card-ticket-notch) ccw,
          vline to var(--card-ticket-corner),
          var(--card-ticket-top-left),
          close
        );
        box-shadow: var(--global-shadow-1);
        clip-path: inset(
          calc(-1 * var(--global-space-fixed-5))
            calc(-1 * var(--global-space-fixed-5)) 0
            calc(-1 * var(--global-space-fixed-5))
        );
      }

      .card--ticket::after {
        inset-block-start: calc(
          anchor(
              --card-ticket-tag center,
              calc(
                100% - var(--card-ticket-corner) - 2 * var(--card-ticket-notch)
              )
            ) - var(--global-border-width-1)
        );
        inset-block-end: 0;
        border-shape: shape(
          from var(--card-ticket-notch) 0,
          hline to calc(100% - var(--card-ticket-notch)),
          arc to 100% var(--card-ticket-notch) of var(--card-ticket-notch) ccw,
          vline to
            calc(
              100% - var(--card-ticket-corner) - var(--card-ticket-bottom-depth)
            ),
          var(--card-ticket-bottom-right),
          line to 50% 100%,
          line to var(--card-ticket-corner)
            calc(100% - var(--card-ticket-bottom-depth)),
          var(--card-ticket-bottom-left),
          vline to var(--card-ticket-notch),
          arc to var(--card-ticket-notch) 0 of var(--card-ticket-notch) ccw,
          close
        );
        box-shadow: var(--global-shadow-1);
        clip-path: inset(
          0 calc(-1 * var(--global-space-fixed-5))
            calc(-1 * var(--global-space-fixed-5))
            calc(-1 * var(--global-space-fixed-5))
        );
      }
    }
  }
}

@supports not (border-shape: shape(from 0 0, line to 100% 100%, close)) {
  @media (forced-colors: none) {
    .card--ticket:not(.card--shape-preview) {
      --card-ticket-notch: var(--global-space-fixed-3);
      --card-ticket-notch-center: calc(
        100% - var(--global-border-radius-2) - 2 * var(--card-ticket-notch)
      );
      --card-ticket-fallback-shape: polygon(
        0 0,
        50% var(--card-ticket-top-depth),
        100% 0,
        100% calc(var(--card-ticket-notch-center) - var(--card-ticket-notch)),
        calc(100% - var(--card-ticket-notch) * 0.7)
          calc(var(--card-ticket-notch-center) - var(--card-ticket-notch) * 0.7),
        calc(100% - var(--card-ticket-notch)) var(--card-ticket-notch-center),
        calc(100% - var(--card-ticket-notch) * 0.7)
          calc(var(--card-ticket-notch-center) + var(--card-ticket-notch) * 0.7),
        100% calc(var(--card-ticket-notch-center) + var(--card-ticket-notch)),
        100% calc(100% - var(--card-ticket-bottom-depth)),
        50% 100%,
        0 calc(100% - var(--card-ticket-bottom-depth)),
        0 calc(var(--card-ticket-notch-center) + var(--card-ticket-notch)),
        calc(var(--card-ticket-notch) * 0.7)
          calc(var(--card-ticket-notch-center) + var(--card-ticket-notch) * 0.7),
        var(--card-ticket-notch) var(--card-ticket-notch-center),
        calc(var(--card-ticket-notch) * 0.7)
          calc(var(--card-ticket-notch-center) - var(--card-ticket-notch) * 0.7),
        0 calc(var(--card-ticket-notch-center) - var(--card-ticket-notch))
      );

      position: relative;
      background: transparent;
      box-shadow: none;
      isolation: isolate;
    }

    .card--ticket:not(.card--shape-preview)::before {
      content: none;
    }

    .card--ticket:not(.card--shape-preview)::after {
      content: "";
      position: absolute;
      inset: 0;
      z-index: -1;
      background: var(--global-content-background-color);
      clip-path: var(--card-ticket-fallback-shape);
      pointer-events: none;
    }

    .card--ticket:not(.card--shape-preview) > .card__ticket-shadow {
      display: block;
      position: absolute;
      inset: 0;
      z-index: -2;
      filter: drop-shadow(var(--global-drop-shadow-1));
      pointer-events: none;
      transition: filter var(--global-duration-2) var(--ease-in-out-cubic);
    }

    .card--ticket:not(.card--shape-preview) > .card__ticket-shadow::before {
      content: "";
      position: absolute;
      inset: 0;
      background: var(--global-content-background-color);
      clip-path: var(--card-ticket-fallback-shape);
    }

    .card--ticket:not(.card--shape-preview):is(:hover, :focus-within)
      > .card__ticket-shadow {
      filter: drop-shadow(var(--global-drop-shadow-2-middle));
    }
  }
}

@media (forced-colors: none) {
  .card--ticket.card--shape-ticket-interlocking {
    --card-ticket-corner: var(--global-border-radius-2);
    // Cubic approximation of the shared squircle corners.
    --card-ticket-corner-control: calc(var(--card-ticket-corner) * 0.08);
    --card-ticket-top-right: curve to 100% var(--card-ticket-corner) with
      calc(100% - var(--card-ticket-corner-control)) 0 / 100%
      var(--card-ticket-corner-control);
    --card-ticket-top-left: curve to var(--card-ticket-corner) 0 with 0
      var(--card-ticket-corner-control) / var(--card-ticket-corner-control) 0;
    --card-ticket-bottom-right: curve to calc(100% - var(--card-ticket-corner))
      calc(100% - var(--card-ticket-bottom-depth)) with 100%
      calc(
        100% - var(--card-ticket-bottom-depth) - var(
            --card-ticket-corner-control
          )
      ) /
      calc(100% - var(--card-ticket-corner-control))
      calc(100% - var(--card-ticket-bottom-depth));
    --card-ticket-bottom-left: curve to 0
      calc(100% - var(--card-ticket-corner) - var(--card-ticket-bottom-depth))
      with var(--card-ticket-corner-control)
      calc(100% - var(--card-ticket-bottom-depth)) / 0
      calc(
        100% - var(--card-ticket-bottom-depth) - var(
            --card-ticket-corner-control
          )
      );
    --card-header-shape: polygon(
      0 0,
      50% var(--card-ticket-top-depth),
      100% 0,
      100% 100%,
      0 100%
    );
  }

  .card--shape-ticket-interlocking::after,
  .card--shape-ticket-interlocking > .card__ticket-shadow,
  .card--shape-ticket-interlocking > .card__ticket-shadow::before {
    border-radius: inherit;
    corner-shape: inherit;
  }

  .card--shape-ticket-interlocking ~ .card--shape-ticket-interlocking {
    --card-ticket-top-depth: var(--global-space-fixed-3);
  }

  .card--shape-ticket-interlocking:has(~ .card--shape-ticket-interlocking) {
    --card-ticket-bottom-depth: var(--global-space-fixed-3);
  }
}
</style>
