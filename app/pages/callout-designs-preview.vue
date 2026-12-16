<template>
  <div class="callout-gallery">
    <header class="callout-gallery__header">
      <h1 class="callout-gallery__title">20 full-callout shapes</h1>
      <p class="callout-gallery__introduction">
        Each option changes the silhouette of the entire callout: its background
        and outline, not just its left border. The original is shown separately.
        Use the site's theme button to compare light and dark.
      </p>
    </header>

    <section
      class="callout-gallery__baseline"
      aria-labelledby="original-callout">
      <h2 id="original-callout" class="callout-gallery__name">
        Original reference
      </h2>
      <div class="callout-gallery__sample callout-gallery__sample--original">
        <p class="callout-gallery__sample-title">A useful update</p>
        <p class="callout-gallery__sample-body">
          The existing callout has a rectangular background and a straight left
          border. Compare it with the twenty complete shapes below.
        </p>
      </div>
    </section>

    <ol class="callout-gallery__list">
      <li
        v-for="(option, index) in options"
        :key="option.id"
        class="callout-gallery__item">
        <h2 class="callout-gallery__name">
          {{ index + 1 }}. {{ option.name }}
        </h2>
        <p class="callout-gallery__description">{{ option.description }}</p>
        <div
          class="callout-gallery__sample"
          :class="`callout-gallery__sample--${option.id}`">
          <p class="callout-gallery__sample-title">A useful update</p>
          <p class="callout-gallery__sample-body">
            Updated the configuration examples and explained how to apply the
            changes. Read the
            <NuxtLink to="/gitattributes-best-practices/"
              >full article</NuxtLink
            >
            for more details.
          </p>
        </div>
      </li>
    </ol>
  </div>
</template>

<script setup lang="ts">
if (!import.meta.dev) {
  throw createError({ status: 404, statusText: "Page Not Found" });
}

useHead({ title: "20 full-callout shapes" });
useRobotsRule("noindex, nofollow");

const options = [
  {
    id: "rounded",
    name: "Rounded rectangle",
    description: "Soft corners on the whole panel.",
  },
  {
    id: "capsule",
    name: "Capsule",
    description: "Deeply rounded ends for a pill-shaped panel.",
  },
  {
    id: "chamfer",
    name: "Chamfered panel",
    description: "All four corners cut diagonally.",
  },
  {
    id: "corner",
    name: "Single cut",
    description: "A pronounced cut across the top-right corner.",
  },
  {
    id: "opposite",
    name: "Opposite cuts",
    description: "Diagonal cuts at top-left and bottom-right.",
  },
  {
    id: "tag",
    name: "Arrow tag",
    description: "The whole right edge comes to a point.",
  },
  {
    id: "hexagon",
    name: "Hexagonal label",
    description: "Both ends taper into broad points.",
  },
  {
    id: "speech-left",
    name: "Left-tail bubble",
    description: "A complete panel with a lower-left speech tail.",
  },
  {
    id: "speech-right",
    name: "Right-tail bubble",
    description: "A complete panel with a lower-right speech tail.",
  },
  {
    id: "ticket",
    name: "Ticket",
    description: "Deep notches in the middle of both sides.",
  },
  {
    id: "inset-corners",
    name: "Inset corners",
    description: "Square cut-outs at all four corners.",
  },
  {
    id: "ribbon",
    name: "Ribbon banner",
    description: "A full-width banner with a V cut in its right end.",
  },
  {
    id: "fold",
    name: "Folded note",
    description: "A paper-like panel with a folded bottom-right silhouette.",
  },
  {
    id: "slant",
    name: "Slanted panel",
    description: "Parallel diagonal sides, with upright text.",
  },
  {
    id: "organic",
    name: "Organic panel",
    description: "Alternating deep and shallow curved corners.",
  },
  {
    id: "wave",
    name: "Wave edge",
    description: "A panel with an undulating lower edge.",
  },
  {
    id: "torn",
    name: "Torn paper",
    description: "An irregular zigzag across the entire bottom.",
  },
  {
    id: "steps",
    name: "Stepped panel",
    description: "Stair-step corners on opposite sides.",
  },
  {
    id: "tab",
    name: "Folder tab",
    description: "A raised tab built into the panel's top edge.",
  },
  {
    id: "plaque",
    name: "Plaque",
    description: "A broad central body with shoulders at both ends.",
  },
];
</script>

<style lang="scss" scoped>
.callout-gallery {
  --callout-cut: 1.5rem;
  --callout-cut-double: calc(var(--callout-cut) * 2);
  --callout-cut-half: calc(var(--callout-cut) / 2);
  --callout-padding: 2.5rem;

  max-inline-size: calc(var(--global-content-width-maximum) * 2);
  margin-inline: auto;
  padding: var(--global-space-fixed-5);
}

.callout-gallery__header,
.callout-gallery__baseline {
  margin-block-end: var(--global-space-fixed-6);
}

.callout-gallery__title {
  margin-block-end: var(--global-space-fixed-3);
}

.callout-gallery__introduction,
.callout-gallery__description {
  min-inline-size: 0;
  color: var(--global-body-color);
}

.callout-gallery__list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  gap: var(--global-space-fixed-6) var(--global-space-fixed-5);
  padding: 0;
  list-style: none;
}

.callout-gallery__item {
  display: grid;
  grid-template-rows: auto auto 1fr;
  min-inline-size: 0;
  margin: 0;
}

.callout-gallery__name {
  margin-block-end: var(--global-space-fixed-2);
  font-size: var(--global-font-size-3);
}

.callout-gallery__description {
  margin-block-end: var(--global-space-fixed-3);
}

.callout-gallery__sample {
  position: relative;
  isolation: isolate;
  padding: var(--callout-padding);
  color: var(--global-info-body-color);

  &::before,
  &::after {
    content: "";

    position: absolute;
    inset: 0;
    z-index: 0;
    clip-path: var(--callout-shape);
    pointer-events: none;

    @supports (border-shape: polygon(0 0, 100% 0, 100% 100%)) {
      border-shape: var(--callout-shape);
      clip-path: none;
    }
  }

  &::before {
    background-color: var(--global-info-border-color);
  }

  &::after {
    inset: var(--global-border-width-2);
    background-color: var(--global-info-background-color);
  }
}

.callout-gallery__sample-title {
  position: relative;
  z-index: 1;
  min-inline-size: 0;
  margin-block-end: var(--global-space-fixed-3);
  color: var(--global-info-title-color);
  font-weight: var(--global-font-weight-semi-bold);
  line-height: var(--global-line-height-3);
}

.callout-gallery__sample-body {
  position: relative;
  z-index: 1;
  min-inline-size: 0;
  margin: 0;
}

.callout-gallery__sample--original {
  padding: var(--global-space-fixed-4) var(--global-space-fixed-5);
  border-inline-start: var(--global-border-width-5) solid
    var(--global-info-border-color);
  background-color: var(--global-info-background-color);

  &::before,
  &::after {
    content: none;
  }
}

.callout-gallery__sample--rounded {
  --callout-shape: inset(0 round var(--global-border-radius-2));
}

.callout-gallery__sample--capsule {
  --callout-shape: inset(0 round var(--callout-cut-double));
}

.callout-gallery__sample--chamfer {
  --callout-shape: polygon(
    var(--callout-cut) 0,
    calc(100% - var(--callout-cut)) 0,
    100% var(--callout-cut),
    100% calc(100% - var(--callout-cut)),
    calc(100% - var(--callout-cut)) 100%,
    var(--callout-cut) 100%,
    0 calc(100% - var(--callout-cut)),
    0 var(--callout-cut)
  );
}

.callout-gallery__sample--corner {
  --callout-shape: polygon(
    0 0,
    calc(100% - var(--callout-cut-double)) 0,
    100% var(--callout-cut-double),
    100% 100%,
    0 100%
  );
}

.callout-gallery__sample--opposite {
  --callout-shape: polygon(
    var(--callout-cut) 0,
    100% 0,
    100% calc(100% - var(--callout-cut)),
    calc(100% - var(--callout-cut)) 100%,
    0 100%,
    0 var(--callout-cut)
  );
}

.callout-gallery__sample--tag {
  --callout-shape: polygon(
    0 0,
    calc(100% - var(--callout-cut)) 0,
    100% 50%,
    calc(100% - var(--callout-cut)) 100%,
    0 100%
  );
}

.callout-gallery__sample--hexagon {
  --callout-shape: polygon(
    var(--callout-cut) 0,
    calc(100% - var(--callout-cut)) 0,
    100% 50%,
    calc(100% - var(--callout-cut)) 100%,
    var(--callout-cut) 100%,
    0 50%
  );
}

.callout-gallery__sample--speech-left {
  --callout-shape: polygon(
    0 0,
    100% 0,
    100% calc(100% - var(--callout-cut)),
    var(--callout-cut-double) calc(100% - var(--callout-cut)),
    var(--callout-cut) 100%,
    var(--callout-cut) calc(100% - var(--callout-cut)),
    0 calc(100% - var(--callout-cut))
  );
}

.callout-gallery__sample--speech-right {
  --callout-shape: polygon(
    0 0,
    100% 0,
    100% calc(100% - var(--callout-cut)),
    calc(100% - var(--callout-cut)) calc(100% - var(--callout-cut)),
    calc(100% - var(--callout-cut)) 100%,
    calc(100% - var(--callout-cut-double)) calc(100% - var(--callout-cut)),
    0 calc(100% - var(--callout-cut))
  );
}

.callout-gallery__sample--ticket {
  --callout-shape: polygon(
    0 0,
    100% 0,
    100% calc(50% - var(--callout-cut-half)),
    calc(100% - var(--callout-cut)) 50%,
    100% calc(50% + var(--callout-cut-half)),
    100% 100%,
    0 100%,
    0 calc(50% + var(--callout-cut-half)),
    var(--callout-cut) 50%,
    0 calc(50% - var(--callout-cut-half))
  );
}

.callout-gallery__sample--inset-corners {
  --callout-shape: polygon(
    var(--callout-cut) 0,
    calc(100% - var(--callout-cut)) 0,
    calc(100% - var(--callout-cut)) var(--callout-cut),
    100% var(--callout-cut),
    100% calc(100% - var(--callout-cut)),
    calc(100% - var(--callout-cut)) calc(100% - var(--callout-cut)),
    calc(100% - var(--callout-cut)) 100%,
    var(--callout-cut) 100%,
    var(--callout-cut) calc(100% - var(--callout-cut)),
    0 calc(100% - var(--callout-cut)),
    0 var(--callout-cut),
    var(--callout-cut) var(--callout-cut)
  );
}

.callout-gallery__sample--ribbon {
  --callout-shape: polygon(
    0 0,
    100% 0,
    calc(100% - var(--callout-cut)) 50%,
    100% 100%,
    0 100%
  );
}

.callout-gallery__sample--fold {
  --callout-shape: polygon(
    0 0,
    100% 0,
    100% calc(100% - var(--callout-cut-double)),
    calc(100% - var(--callout-cut)) calc(100% - var(--callout-cut-double)),
    calc(100% - var(--callout-cut)) calc(100% - var(--callout-cut)),
    calc(100% - var(--callout-cut-double)) 100%,
    0 100%
  );
}

.callout-gallery__sample--slant {
  --callout-shape: polygon(
    var(--callout-cut) 0,
    100% 0,
    calc(100% - var(--callout-cut)) 100%,
    0 100%
  );
}

.callout-gallery__sample--organic {
  --callout-shape: inset(
    0 round var(--callout-cut-double) var(--callout-cut-half)
  );
}

.callout-gallery__sample--wave {
  --callout-shape: polygon(
    0 0,
    100% 0,
    100% calc(100% - var(--callout-cut-half)),
    90% calc(100% - var(--callout-cut)),
    80% calc(100% - var(--callout-cut-half)),
    70% 100%,
    60% calc(100% - var(--callout-cut-half)),
    50% calc(100% - var(--callout-cut)),
    40% calc(100% - var(--callout-cut-half)),
    30% 100%,
    20% calc(100% - var(--callout-cut-half)),
    10% calc(100% - var(--callout-cut)),
    0 calc(100% - var(--callout-cut-half))
  );
}

.callout-gallery__sample--torn {
  --callout-shape: polygon(
    0 0,
    100% 0,
    100% 100%,
    90% calc(100% - var(--callout-cut-half)),
    82% 100%,
    73% calc(100% - var(--callout-cut)),
    65% 100%,
    52% calc(100% - var(--callout-cut-half)),
    44% 100%,
    35% calc(100% - var(--callout-cut)),
    25% 100%,
    12% calc(100% - var(--callout-cut-half)),
    0 100%
  );
}

.callout-gallery__sample--steps {
  --callout-shape: polygon(
    var(--callout-cut) 0,
    100% 0,
    100% calc(100% - var(--callout-cut)),
    calc(100% - var(--callout-cut-half)) calc(100% - var(--callout-cut)),
    calc(100% - var(--callout-cut-half)) calc(100% - var(--callout-cut-half)),
    calc(100% - var(--callout-cut)) calc(100% - var(--callout-cut-half)),
    calc(100% - var(--callout-cut)) 100%,
    0 100%,
    0 var(--callout-cut),
    var(--callout-cut-half) var(--callout-cut),
    var(--callout-cut-half) var(--callout-cut-half),
    var(--callout-cut) var(--callout-cut-half)
  );
}

.callout-gallery__sample--tab {
  --callout-shape: polygon(
    0 0,
    40% 0,
    45% var(--callout-cut),
    100% var(--callout-cut),
    100% 100%,
    0 100%
  );
}

.callout-gallery__sample--plaque {
  --callout-shape: polygon(
    var(--callout-cut) 0,
    calc(100% - var(--callout-cut)) 0,
    calc(100% - var(--callout-cut)) var(--callout-cut-half),
    100% var(--callout-cut),
    100% calc(100% - var(--callout-cut)),
    calc(100% - var(--callout-cut)) calc(100% - var(--callout-cut-half)),
    calc(100% - var(--callout-cut)) 100%,
    var(--callout-cut) 100%,
    var(--callout-cut) calc(100% - var(--callout-cut-half)),
    0 calc(100% - var(--callout-cut)),
    0 var(--callout-cut),
    var(--callout-cut) var(--callout-cut-half)
  );
}

@media (forced-colors: active) {
  .callout-gallery__sample {
    border: var(--global-border-width-2) solid CanvasText;

    &::before,
    &::after {
      content: none;
    }
  }
}
</style>
