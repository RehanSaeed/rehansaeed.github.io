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
        {{ treatmentDescription }} Applies to all four shapes; the original
        reference stays unchanged.
      </p>
    </fieldset>

    <section
      class="callout-gallery__baseline"
      aria-labelledby="original-callout">
      <h2 id="original-callout" class="callout-gallery__name">
        Original with squircle corners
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
        v-for="option in options"
        :key="option.id"
        :value="option.number"
        class="callout-gallery__item">
        <h2 class="callout-gallery__name">
          {{ option.number }}. {{ option.name }}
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
    id: "corner",
    number: 4,
    name: "Single cut",
    description: "A pronounced cut across the top-right corner.",
  },
  {
    id: "tag",
    number: 6,
    name: "Arrow tag — rounded tip",
    description: "Rounded right corners and a rounded point.",
  },
  {
    id: "tag-sharp",
    number: 6,
    name: "Arrow tag — sharp tip",
    description: "Rounded right corners and a sharp point.",
  },
  {
    id: "tab",
    number: 19,
    name: "Folder tab",
    description: "A raised tab built into the panel's top edge.",
  },
];
</script>

<style lang="scss" scoped>
.callout-gallery {
  --callout-cut: 1rem;
  --callout-cut-double: calc(var(--callout-cut) * 2);
  --callout-radius: var(--global-border-radius-2);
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
  border-start-end-radius: var(--callout-radius);
  border-end-end-radius: var(--callout-radius);
  corner-shape: squircle;
  background-color: var(--global-info-background-color);

  &::before,
  &::after {
    content: none;
  }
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

.callout-gallery__sample--tag,
.callout-gallery__sample--tag-sharp {
  --callout-shape: polygon(
    0 0,
    calc(100% - var(--callout-cut)) 0,
    100% 50%,
    calc(100% - var(--callout-cut)) 100%,
    0 100%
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

@supports (clip-path: shape(from 0 0, line to 100% 0, close)) {
  .callout-gallery__sample--corner {
    --callout-shape: shape(
      from 0 0,
      line to calc(100% - var(--callout-cut-double)) 0,
      line to 100% var(--callout-cut-double),
      line to 100% calc(100% - var(--callout-radius)),
      curve to calc(100% - var(--callout-radius)) 100% with 100%
        calc(100% - var(--callout-radius) * 0.2) from origin /
        calc(100% - var(--callout-radius) * 0.2) 100% from origin,
      line to 0 100%,
      close
    );
  }

  .callout-gallery__sample--tag,
  .callout-gallery__sample--tag-sharp {
    --callout-shape: shape(
      from 0 0,
      line to calc(100% - var(--callout-cut) - var(--callout-radius)) 0,
      curve to calc(100% - var(--callout-cut) * 0.8) 10% with
        calc(100% - var(--callout-cut) - var(--callout-radius) * 0.2) 0 from
        origin / calc(100% - var(--callout-cut) * 0.96) 2% from origin,
      line to calc(100% - var(--callout-cut) * 0.4)
        calc(50% - min(var(--callout-radius), 20%)),
      var(--callout-tip),
      line to calc(100% - var(--callout-cut) * 0.8) 90%,
      curve to calc(100% - var(--callout-cut) - var(--callout-radius)) 100% with
        calc(100% - var(--callout-cut) * 0.96) 98% from origin /
        calc(100% - var(--callout-cut) - var(--callout-radius) * 0.2) 100% from
        origin,
      line to 0 100%,
      close
    );
  }

  .callout-gallery__sample--tag {
    --callout-tip: curve to calc(100% - var(--callout-cut) * 0.4)
      calc(50% + min(var(--callout-radius), 20%)) with 100% 50% from origin /
      100% 50% from origin;
  }

  .callout-gallery__sample--tag-sharp {
    --callout-tip:
      line to 100% 50%,
      line to calc(100% - var(--callout-cut) * 0.4)
        calc(50% + min(var(--callout-radius), 20%));
  }

  .callout-gallery__sample--tab {
    --callout-shape: shape(
      from 0 0,
      line to 40% 0,
      line to 45% var(--callout-cut),
      line to calc(100% - var(--callout-radius)) var(--callout-cut),
      curve to 100% calc(var(--callout-cut) + var(--callout-radius)) with
        calc(100% - var(--callout-radius) * 0.2) var(--callout-cut) from
        origin / 100% calc(var(--callout-cut) + var(--callout-radius) * 0.2)
        from origin,
      line to 100% calc(100% - var(--callout-radius)),
      curve to calc(100% - var(--callout-radius)) 100% with 100%
        calc(100% - var(--callout-radius) * 0.2) from origin /
        calc(100% - var(--callout-radius) * 0.2) 100% from origin,
      line to 0 100%,
      close
    );
  }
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
