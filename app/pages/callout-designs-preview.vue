<template>
  <div class="callout-gallery">
    <header class="callout-gallery__header">
      <h1 class="callout-gallery__title">20 shaped callout accents</h1>
      <p class="callout-gallery__introduction">
        Twenty different silhouettes, not twenty variations in line thickness.
        Each shape replaces only the left accent; the content stays rectangular.
        Use the site's theme button to compare light and dark.
      </p>
      <p class="callout-gallery__introduction">
        The accents are deliberately wider here so their shapes are easy to
        compare. We can make your favourite more subtle afterwards.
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
          The existing callout has a straight left border. All twenty
          alternatives below change that silhouette.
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

useHead({ title: "20 shaped callout accents" });
useRobotsRule("noindex, nofollow");

const options = [
  {
    id: "capsule",
    name: "Capsule",
    description: "An inset bar with fully rounded ends.",
  },
  {
    id: "leaf",
    name: "Leaf",
    description: "A broad curved middle, tapering to opposite corners.",
  },
  {
    id: "spindle",
    name: "Spindle",
    description: "A long diamond with a sharp point at either end.",
  },
  {
    id: "hourglass",
    name: "Hourglass",
    description: "Wide ends drawn into a narrow waist.",
  },
  {
    id: "lightning",
    name: "Lightning",
    description: "A single angular bolt down the left edge.",
  },
  {
    id: "sawtooth",
    name: "Sawtooth",
    description: "A straight outside edge with four deep triangular teeth.",
  },
  {
    id: "wave",
    name: "Wave",
    description: "A flowing ribbon that bends from side to side.",
  },
  {
    id: "scallops",
    name: "Scallops",
    description: "Three broad, rounded lobes along the inside edge.",
  },
  {
    id: "bracket",
    name: "Square bracket",
    description: "A fine vertical stem with long square arms.",
  },
  {
    id: "flag",
    name: "Heading flag",
    description: "A prominent triangular flag above a slender stem.",
  },
  {
    id: "arrow",
    name: "Centre arrow",
    description: "A large central arrow pointing into the callout.",
  },
  {
    id: "steps",
    name: "Staircase",
    description: "A stepped silhouette that widens towards the bottom.",
  },
  {
    id: "chamfer",
    name: "Chamfer",
    description: "A solid bar with four strongly cut corners.",
  },
  {
    id: "ribbon",
    name: "Bookmark ribbon",
    description: "A broad ribbon with a deep V cut into its foot.",
  },
  {
    id: "fishtail",
    name: "Fishtail",
    description: "A narrow stem that flares into a split tail.",
  },
  {
    id: "diamonds",
    name: "Diamond chain",
    description: "Three diamonds joined at their tips.",
  },
  {
    id: "chevrons",
    name: "Chevron stack",
    description: "Three connected arrowheads pointing right.",
  },
  {
    id: "comb",
    name: "Comb",
    description: "Four square teeth projecting from a slim spine.",
  },
  {
    id: "concave",
    name: "Concave ends",
    description: "A solid bar with deep inward cuts at both ends.",
  },
  {
    id: "parenthesis",
    name: "Parenthesis",
    description: "A curved bracket opening towards the text.",
  },
];
</script>

<style lang="scss" scoped>
.callout-gallery {
  --callout-accent-width: 1.5rem;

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
  padding: var(--global-space-fixed-4) var(--global-space-fixed-5);
  padding-inline-start: calc(
    var(--callout-accent-width) + var(--global-space-fixed-4)
  );
  background-color: var(--global-info-background-color);
  color: var(--global-info-body-color);

  &::before {
    content: "";

    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    inline-size: var(--callout-accent-width);
    background-color: var(--global-info-border-color);
    clip-path: var(--callout-shape);
    pointer-events: none;

    @supports (border-shape: polygon(0 0, 100% 0, 100% 100%)) {
      border-shape: var(--callout-shape);
      clip-path: none;
    }
  }

  &:dir(rtl)::before {
    scale: -1 1;
  }
}

.callout-gallery__sample-title {
  min-inline-size: 0;
  margin-block-end: var(--global-space-fixed-3);
  color: var(--global-info-title-color);
  font-weight: var(--global-font-weight-semi-bold);
  line-height: var(--global-line-height-3);
}

.callout-gallery__sample-body {
  min-inline-size: 0;
  margin: 0;
}

.callout-gallery__sample--original {
  padding-inline-start: var(--global-space-fixed-5);
  border-inline-start: var(--global-border-width-5) solid
    var(--global-info-border-color);

  &::before {
    content: none;
  }
}

.callout-gallery__sample--capsule {
  --callout-shape: inset(8% 0 round 2rem);
}

.callout-gallery__sample--leaf {
  --callout-shape: polygon(
    0 0,
    35% 5%,
    65% 15%,
    85% 30%,
    100% 50%,
    100% 100%,
    65% 95%,
    35% 85%,
    15% 70%,
    0 50%
  );
}

.callout-gallery__sample--spindle {
  --callout-shape: polygon(50% 0, 100% 50%, 50% 100%, 0 50%);
}

.callout-gallery__sample--hourglass {
  --callout-shape: polygon(0 0, 100% 0, 65% 50%, 100% 100%, 0 100%, 35% 50%);
}

.callout-gallery__sample--lightning {
  --callout-shape: polygon(
    45% 0,
    100% 0,
    55% 40%,
    100% 40%,
    15% 100%,
    40% 55%,
    0 55%
  );
}

.callout-gallery__sample--sawtooth {
  --callout-shape: polygon(
    0 0,
    35% 0,
    100% 12.5%,
    35% 25%,
    100% 37.5%,
    35% 50%,
    100% 62.5%,
    35% 75%,
    100% 87.5%,
    35% 100%,
    0 100%
  );
}

.callout-gallery__sample--wave {
  --callout-shape: polygon(
    25% 0,
    65% 0,
    85% 10%,
    100% 20%,
    90% 30%,
    65% 40%,
    40% 50%,
    35% 60%,
    45% 70%,
    70% 80%,
    90% 90%,
    100% 100%,
    60% 100%,
    50% 90%,
    30% 80%,
    5% 70%,
    0 60%,
    5% 50%,
    30% 40%,
    55% 30%,
    60% 20%,
    45% 10%
  );
}

.callout-gallery__sample--scallops {
  --callout-shape: polygon(
    0 0,
    35% 0,
    70% 3%,
    95% 9%,
    100% 16.5%,
    95% 24%,
    70% 30%,
    35% 33%,
    70% 36%,
    95% 42%,
    100% 50%,
    95% 58%,
    70% 64%,
    35% 67%,
    70% 70%,
    95% 76%,
    100% 83.5%,
    95% 91%,
    70% 97%,
    35% 100%,
    0 100%
  );
}

.callout-gallery__sample--bracket {
  --callout-shape: polygon(
    0 0,
    100% 0,
    100% 7%,
    22% 7%,
    22% 93%,
    100% 93%,
    100% 100%,
    0 100%
  );
}

.callout-gallery__sample--flag {
  --callout-shape: polygon(
    0 0,
    100% 0,
    55% 14%,
    100% 28%,
    25% 28%,
    25% 100%,
    0 100%
  );
}

.callout-gallery__sample--arrow {
  --callout-shape: polygon(
    0 0,
    25% 0,
    25% 33%,
    100% 50%,
    25% 67%,
    25% 100%,
    0 100%
  );
}

.callout-gallery__sample--steps {
  --callout-shape: polygon(
    0 0,
    25% 0,
    25% 25%,
    50% 25%,
    50% 50%,
    75% 50%,
    75% 75%,
    100% 75%,
    100% 100%,
    0 100%
  );
}

.callout-gallery__sample--chamfer {
  --callout-shape: polygon(
    40% 0,
    60% 0,
    100% 10%,
    100% 90%,
    60% 100%,
    40% 100%,
    0 90%,
    0 10%
  );
}

.callout-gallery__sample--ribbon {
  --callout-shape: polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%);
}

.callout-gallery__sample--fishtail {
  --callout-shape: polygon(
    35% 0,
    65% 0,
    65% 60%,
    100% 100%,
    50% 85%,
    0 100%,
    35% 60%
  );
}

.callout-gallery__sample--diamonds {
  --callout-shape: polygon(
    50% 0,
    100% 16.5%,
    50% 33%,
    100% 50%,
    50% 67%,
    100% 83.5%,
    50% 100%,
    0 83.5%,
    50% 67%,
    0 50%,
    50% 33%,
    0 16.5%
  );
}

.callout-gallery__sample--chevrons {
  --callout-shape: polygon(
    0 0,
    100% 16.5%,
    30% 33%,
    100% 50%,
    30% 67%,
    100% 83.5%,
    0 100%,
    0 90%,
    55% 83.5%,
    0 77%,
    0 57%,
    55% 50%,
    0 43%,
    0 23%,
    55% 16.5%,
    0 10%
  );
}

.callout-gallery__sample--comb {
  --callout-shape: polygon(
    0 0,
    100% 0,
    100% 14%,
    25% 14%,
    25% 28%,
    100% 28%,
    100% 42%,
    25% 42%,
    25% 57%,
    100% 57%,
    100% 71%,
    25% 71%,
    25% 86%,
    100% 86%,
    100% 100%,
    0 100%
  );
}

.callout-gallery__sample--concave {
  --callout-shape: polygon(0 0, 50% 15%, 100% 0, 100% 100%, 50% 85%, 0 100%);
}

.callout-gallery__sample--parenthesis {
  --callout-shape: polygon(
    100% 0,
    65% 10%,
    40% 25%,
    25% 40%,
    25% 60%,
    40% 75%,
    65% 90%,
    100% 100%,
    55% 100%,
    25% 90%,
    5% 70%,
    0 50%,
    5% 30%,
    25% 10%,
    55% 0
  );
}

@media (forced-colors: active) {
  .callout-gallery__sample {
    border-inline-start: var(--global-border-width-5) solid CanvasText;

    &::before {
      content: none;
    }
  }
}
</style>
