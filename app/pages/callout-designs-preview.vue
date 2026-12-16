<template>
  <div class="callout-gallery" :class="treatmentClasses">
    <header class="callout-gallery__header">
      <p class="callout-gallery__eyebrow">Callout design study</p>
      <h1 class="callout-gallery__title">
        The original, with a different silhouette
      </h1>
      <p class="callout-gallery__introduction">
        Same type, same reading width, same useful left accent. This time the
        whole surface changes shape, on a contrasting backdrop so you can
        actually see its edges.
      </p>
    </header>

    <fieldset class="callout-gallery__controls">
      <legend class="callout-gallery__legend">Border lab</legend>
      <label class="callout-gallery__control">
        <span>Placement</span>
        <select v-model="placement" class="callout-gallery__select">
          <option value="left">Left accent — like the original</option>
          <option value="outline">Full shaped outline</option>
          <option value="both">Left accent + fine outline</option>
        </select>
      </label>
      <label class="callout-gallery__control">
        <span>Border width</span>
        <select v-model="weight" class="callout-gallery__select">
          <option value="hairline">1px — hairline</option>
          <option value="fine">2px — fine</option>
          <option value="medium">4px — medium</option>
          <option value="original">8px — original</option>
          <option value="bold">Extra bold</option>
        </select>
      </label>
      <label class="callout-gallery__control">
        <span>Border transparency</span>
        <select v-model="opacity" class="callout-gallery__select">
          <option value="solid">Opaque</option>
          <option value="soft">65% transparent</option>
          <option value="clear">Fully transparent</option>
        </select>
      </label>
      <p class="callout-gallery__control-note" role="status">
        {{ treatmentDescription }} Applies to all twenty shapes; the original
        reference stays unchanged.
      </p>
    </fieldset>

    <section
      class="callout-gallery__baseline"
      aria-labelledby="original-callout">
      <h2 id="original-callout" class="callout-gallery__name">
        Original reference
      </h2>
      <div class="callout-gallery__stage">
        <div class="callout-gallery__sample callout-gallery__sample--original">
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
        <div class="callout-gallery__stage">
          <div
            class="callout-gallery__sample"
            :class="`callout-gallery__sample--${option.id}`">
            <span class="callout-gallery__surface" aria-hidden="true" />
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
        </div>
      </li>
    </ol>
  </div>
</template>

<script setup lang="ts">
if (!import.meta.dev) {
  throw createError({ status: 404, statusText: "Page Not Found" });
}

useHead({ title: "Callout shape and border lab" });
useRobotsRule("noindex, nofollow");

const placement = ref("left");
const weight = ref("original");
const opacity = ref("solid");
const treatmentClasses = computed(() => [
  `callout-gallery--${placement.value}`,
  `callout-gallery--${weight.value}`,
  `callout-gallery--${opacity.value}`,
]);
const treatmentDescription = computed(() => {
  const placementLabel = new Map([
    ["left", "Left accent"],
    ["outline", "Full outline"],
    ["both", "Left accent and fine outline"],
  ]).get(placement.value);
  const weightLabel = new Map([
    ["hairline", "1px"],
    ["fine", "2px"],
    ["medium", "4px"],
    ["original", "8px"],
    ["bold", "extra bold"],
  ]).get(weight.value);
  const opacityLabel = new Map([
    ["solid", "opaque"],
    ["soft", "65% transparent"],
    ["clear", "fully transparent"],
  ]).get(opacity.value);
  return `${placementLabel}, ${weightLabel}, ${opacityLabel}.`;
});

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
  --callout-cut: 1rem;
  --callout-cut-double: calc(var(--callout-cut) * 2);
  --callout-cut-half: calc(var(--callout-cut) / 2);
  --callout-padding: var(--global-space-fixed-5);
  --callout-border-width: var(--global-border-width-5);
  --callout-border-color: var(--global-info-border-color);
  --callout-outline-width: 0px;
  --callout-accent-width: var(--callout-border-width);
  --callout-stage-color: color-mix(
    in srgb,
    var(--global-content-background-color) 85%,
    var(--global-body-color)
  );

  max-inline-size: calc(
    var(--global-content-width-maximum) + var(--global-space-fixed-7)
  );
  margin-inline: auto;
  padding: var(--global-space-fixed-5);
}

.callout-gallery__header,
.callout-gallery__baseline {
  margin-block-end: var(--global-space-fixed-6);
}

.callout-gallery__eyebrow {
  min-inline-size: 0;
  margin-block-end: var(--global-space-fixed-2);
  color: var(--global-body-color);
  font-size: var(--global-font-size-1);
  font-weight: var(--global-font-weight-bold);
}

.callout-gallery__controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: var(--global-space-fixed-4);
  min-inline-size: 0;
  margin-block-end: var(--global-space-fixed-6);
  padding: var(--global-space-fixed-5);
  border: var(--global-border-width-1) solid var(--global-border-color);
  background-color: var(--global-content-background-color);
}

.callout-gallery__legend {
  padding-inline: var(--global-space-fixed-2);
  font-weight: var(--global-font-weight-semi-bold);
}

.callout-gallery__control {
  display: grid;
  gap: var(--global-space-fixed-2);
  min-inline-size: 0;
  font-size: var(--global-font-size-1);
}

.callout-gallery__select {
  min-inline-size: 0;
  max-inline-size: 100%;
  min-block-size: var(--global-space-fixed-6);
  padding: var(--global-space-fixed-2);
  border: var(--global-border-width-1) solid var(--global-body-color);
  border-radius: var(--global-border-radius-1);
  background-color: var(--global-content-background-color);
  color: var(--global-body-color);
  font: inherit;
}

.callout-gallery__control-note {
  grid-column: 1 / -1;
  min-inline-size: 0;
  margin: 0;
  font-size: var(--global-font-size-1);
}

.callout-gallery__stage {
  min-inline-size: 0;
  padding: var(--global-space-fixed-5);
  border-radius: var(--global-border-radius-2);
  background-color: var(--callout-stage-color);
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
  gap: var(--global-space-fixed-6) var(--global-space-fixed-5);
  padding: 0;
  list-style: none;
}

.callout-gallery__item {
  min-inline-size: 0;
  margin: 0;
}

.callout-gallery__name {
  min-inline-size: 0;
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
  padding-inline-start: calc(
    var(--callout-padding) + var(--global-border-width-5)
  );
  color: var(--global-info-body-color);
}

.callout-gallery__surface {
  position: absolute;
  inset: 0;
  pointer-events: none;

  &::before,
  &::after {
    content: "";

    position: absolute;
    inset: 0;
    clip-path: var(--callout-shape);
    pointer-events: none;

    @supports (border-shape: polygon(0 0, 100% 0, 100% 100%)) {
      border-shape: var(--callout-shape);
      clip-path: none;
    }
  }

  &::before {
    border: var(--callout-outline-width) solid var(--callout-border-color);
    background-color: var(--global-info-background-color);
    background-clip: padding-box;
  }

  &::after {
    background: linear-gradient(
      to right,
      var(--callout-border-color) 0 var(--callout-accent-width),
      transparent var(--callout-accent-width)
    );
  }

  &:dir(rtl)::after {
    scale: -1 1;
  }
}

.callout-gallery--hairline {
  --callout-border-width: var(--global-border-width-1);
}

.callout-gallery--fine {
  --callout-border-width: var(--global-border-width-2);
}

.callout-gallery--medium {
  --callout-border-width: var(--global-border-width-3);
}

.callout-gallery--bold {
  --callout-border-width: var(--global-space-fixed-3);
}

.callout-gallery--outline {
  --callout-outline-width: var(--callout-border-width);
  --callout-accent-width: 0px;
}

.callout-gallery--both {
  --callout-outline-width: var(--global-border-width-1);
}

.callout-gallery--soft {
  --callout-border-color: color-mix(
    in srgb,
    var(--global-info-border-color) 35%,
    transparent
  );
}

.callout-gallery--clear {
  --callout-border-color: transparent;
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
  }

  .callout-gallery__surface {
    display: none;
  }
}
</style>
