<template>
  <component
    class="card"
    :is="tag"
    :class="{
      'card--compact': compact,
      'card--hoverable': hoverable,
      'card--focusable': focusable,
      'card--ticket': ticket,
    }">
    <slot />
  </component>
</template>

<script setup lang="ts">
defineOptions({ name: "u-card" });
defineProps({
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
</script>

<style lang="scss">
@use "~/assets/style/abstracts/type";

@scope (.card) to (:scope .card) {
  :scope {
    --card-space: var(--global-space-fluid-6);

    background-color: var(--global-content-background-color);
    border-radius: var(--global-border-radius-2);
    corner-shape: squircle;
    box-shadow: var(--global-shadow-1);
    padding: var(--card-space);
    transition: translate var(--global-duration-2) var(--ease-in-out-cubic);
    will-change: translate;

    @include type.word-wrap();
  }

  :where(:scope).card--compact {
    --card-space: calc(var(--global-space-fluid-6) * 0.85);

    font-size: max(16px, 0.85em);
    inline-size: 100%;
    max-inline-size: var(--global-space-card-max-width);
    justify-self: center;
  }

  :where(:scope).card--hoverable,
  :where(:scope).card--focusable {
    position: relative;
  }

  :where(:scope).card--hoverable:hover,
  :where(:scope).card--focusable:focus-within {
    translate: 0 -5px;
  }

  :where(:scope).card--hoverable::before,
  :where(:scope).card--focusable::before {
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

  :where(:scope).card--hoverable:hover::before,
  :where(:scope).card--focusable:focus-within::before {
    opacity: 1;
  }

  :where(:scope).card--ticket {
    --card-ticket-notch-center: calc(
      100% - var(
          --card-ticket-offset,
          calc(
            var(--card-space) + var(--global-space-fixed-5) +
              var(--global-space-fixed-4)
          )
        )
    );
  }

  @supports (border-shape: shape(from 0 0, line to 100% 100%, close)) {
    @media (forced-colors: none) {
      :where(:scope).card--ticket {
        --card-ticket-corner: var(--global-border-radius-2);
        --card-ticket-notch: var(--global-space-fixed-3);
        --card-ticket-shape: shape(
          from var(--card-ticket-corner) 0,
          line to calc(100% - var(--card-ticket-corner)) 0,
          arc to 100% var(--card-ticket-corner) of var(--card-ticket-corner) cw,
          vline to
            calc(var(--card-ticket-notch-center) - var(--card-ticket-notch)),
          arc to 100%
            calc(var(--card-ticket-notch-center) + var(--card-ticket-notch)) of
            var(--card-ticket-notch) ccw,
          vline to calc(100% - var(--card-ticket-corner)),
          arc to calc(100% - var(--card-ticket-corner)) 100% of
            var(--card-ticket-corner) cw,
          hline to var(--card-ticket-corner),
          arc to 0 calc(100% - var(--card-ticket-corner)) of
            var(--card-ticket-corner) cw,
          vline to
            calc(var(--card-ticket-notch-center) + var(--card-ticket-notch)),
          arc to 0
            calc(var(--card-ticket-notch-center) - var(--card-ticket-notch)) of
            var(--card-ticket-notch) ccw,
          vline to var(--card-ticket-corner),
          arc to var(--card-ticket-corner) 0 of var(--card-ticket-corner) cw,
          close
        );

        position: relative;
        background: transparent;
        box-shadow: none;
        isolation: isolate;
      }

      :where(:scope).card--ticket::before,
      :where(:scope).card--ticket::after {
        border-shape: var(--card-ticket-shape);
        pointer-events: none;
      }

      :where(:scope).card--ticket::after {
        content: "";

        position: absolute;
        inset: 0;
        z-index: -1;

        background: var(--global-content-background-color);
        box-shadow: var(--global-shadow-1);
      }
    }
  }
}
</style>
