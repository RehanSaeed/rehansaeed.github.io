<template>
  <div class="layout-lab">
    <header class="layout-lab__intro">
      <p class="layout-lab__eyebrow">An experiment, not the live design</p>
      <h1 class="layout-lab__heading">The layout lab</h1>
      <p class="layout-lab__copy">
        Fifteen ways to explore the real blog and portfolio. Pick a collection
        and a direction; your choices are reflected in the URL.
      </p>
    </header>

    <form class="layout-lab__controls" @submit.prevent>
      <label class="layout-lab__label" for="collection">
        Collection
        <select
          id="collection"
          v-model="collection"
          class="layout-lab__select"
          :disabled="!ready">
          <option value="blog">Blog</option>
          <option value="portfolio">Portfolio</option>
        </select>
      </label>
      <label class="layout-lab__label" for="concept">
        Layout concept
        <select
          id="concept"
          v-model="conceptId"
          class="layout-lab__select"
          :disabled="!ready">
          <option v-for="idea in ideas" :key="idea.id" :value="idea.id">
            {{ idea.number }}. {{ idea.name }}
          </option>
        </select>
      </label>
    </form>

    <div class="layout-lab__summary" aria-live="polite">
      <p class="layout-lab__eyebrow">Concept {{ concept.number }} / 15</p>
      <h2 class="layout-lab__concept">{{ concept.name }}</h2>
      <p class="layout-lab__copy">{{ concept.description }}</p>
      <p class="layout-lab__support">{{ concept.support }}</p>
    </div>

    <template v-if="collection === 'blog'">
      <h2 class="layout-lab__section-title">Latest from the blog</h2>
      <div class="layout-lab__grid" :class="`layout-lab__grid--${concept.id}`">
        <u-post-card
          v-for="(post, index) of posts"
          :key="post.id"
          class="layout-lab__item"
          :post="post"
          :priority="index === 0" />
      </div>
      <p class="layout-lab__more">
        Showing the latest ten posts. <NuxtLink to="/">Visit the blog</NuxtLink>
        for the full archive.
      </p>
    </template>
    <template v-else>
      <section
        v-for="section of portfolioSections"
        :key="section.id"
        class="layout-lab__section"
        :aria-labelledby="section.id">
        <h2 :id="section.id" class="layout-lab__section-title">
          {{ section.title }}
        </h2>
        <u-portfolio-statistics v-if="section.id === 'lab-open-source'" />
        <div
          class="layout-lab__grid"
          :class="`layout-lab__grid--${concept.id}`">
          <u-portfolio-card
            v-for="(project, index) of section.items"
            :key="project.id"
            class="layout-lab__item"
            :portfolio="project"
            :priority="index === 0" />
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
const ideas = [
  {
    id: "feature",
    number: "01",
    name: "Cover story",
    description:
      "A generous lead story gives way to a balanced two-column journal.",
    support: "CSS Grid with a single-column fallback on small screens.",
  },
  {
    id: "bento",
    number: "02",
    name: "Editorial bento",
    description:
      "A repeating rhythm of one wide feature and two compact companions.",
    support: "CSS Grid; cards remain in reading order.",
  },
  {
    id: "columns",
    number: "03",
    name: "Even columns",
    description:
      "A calm, equal-width magazine shelf for comparing stories side by side.",
    support: "Responsive CSS Grid.",
  },
  {
    id: "rail",
    number: "04",
    name: "Reading rail",
    description:
      "A focused, narrow stream puts the writing and images centre stage.",
    support: "Intrinsic CSS Grid.",
  },
  {
    id: "stagger",
    number: "05",
    name: "Stepped gallery",
    description:
      "Alternating inset cards create a gentle visual zigzag without changing reading order.",
    support: "CSS Grid placement with a narrow-screen fallback.",
  },
  {
    id: "triptych",
    number: "06",
    name: "Triptych",
    description:
      "Three compact columns create a browsable, image-rich overview.",
    support: "CSS Grid adapts to available space.",
  },
  {
    id: "alternating",
    number: "07",
    name: "Alternating features",
    description: "A wide story alternates with pairs of smaller stories.",
    support: "CSS Grid; no dense packing or reordered content.",
  },
  {
    id: "spotlight",
    number: "08",
    name: "Spotlight pairs",
    description:
      "A large leading card sits beside a sequence of smaller cards.",
    support: "CSS Grid placement; falls back to one column.",
  },
  {
    id: "masonry",
    number: "09",
    name: "Masonry study",
    description:
      "A waterfall of differently sized cards, with a conventional grid where masonry is unavailable.",
    support:
      "Experimental CSS masonry syntax is not broadly supported; the grid fallback is intentional.",
  },
  {
    id: "container",
    number: "10",
    name: "Container-aware",
    description:
      "The collection chooses one, two or three columns from its own available width.",
    support:
      "Container queries progressively enhance a responsive grid fallback.",
  },
  {
    id: "subgrid",
    number: "11",
    name: "Aligned shelves",
    description: "Cards sit on shared grid tracks for a more structured shelf.",
    support: "Subgrid progressively enhances a regular grid fallback.",
  },
  {
    id: "scroll",
    number: "12",
    name: "Scroll reveal",
    description:
      "A restrained entrance adds a little movement to the regular grid as cards enter view.",
    support:
      "Scroll-driven animations are progressive enhancement; cards stay visible without support or with reduced motion.",
  },
  {
    id: "compact",
    number: "13",
    name: "Compact catalogue",
    description:
      "A tighter, dense-looking catalogue makes more projects visible at once.",
    support: "Intrinsic CSS Grid without changing the content order.",
  },
  {
    id: "framed",
    number: "14",
    name: "Framed features",
    description:
      "A pair of large features followed by a quieter two-column collection.",
    support: "CSS Grid with responsive spans.",
  },
  {
    id: "cascade",
    number: "15",
    name: "The cascade",
    description:
      "An asymmetric sequence of large and small cards gives the page an editorial pace.",
    support: "CSS Grid; narrow screens return to a single stream.",
  },
] as const;

const route = useRoute();
const router = useRouter();
const ready = ref(false);
onMounted(() => {
  ready.value = true;
});
const collection = ref(
  route.query.collection === "portfolio" ? "portfolio" : "blog",
);
const conceptId = ref(
  ideas.find((idea) => idea.id === route.query.concept)?.id ?? "feature",
);
const concept = computed(
  () => ideas.find((idea) => idea.id === conceptId.value) ?? ideas[0],
);
watch([collection, conceptId], ([nextCollection, nextConcept]) => {
  void router.replace({
    query: { collection: nextCollection, concept: nextConcept },
  });
});
useHead({
  title: "Layout lab",
  meta: [{ name: "robots", content: "noindex, nofollow" }],
});

const { data: posts } = await useAsyncData("layout-lab-posts", () =>
  queryCollection("posts")
    .where("published", "=", true)
    .order("date", "DESC")
    .limit(10)
    .select(
      "id",
      "title",
      "date",
      "dateModified",
      "timeToRead",
      "description",
      "heroImage",
      "permalink",
      "tags",
    )
    .all(),
);
const { data: portfolio } = await useAsyncData("layout-lab-portfolio", () =>
  queryCollection("portfolio")
    .where("published", "=", true)
    .order("nugetDownloads", "DESC")
    .order("stars", "DESC")
    .order("title", "ASC")
    .select(
      "id",
      "title",
      "description",
      "heroImage",
      "permalink",
      "tags",
      "repository",
      "stars",
      "forks",
      "nugetPackages",
      "nugetDownloads",
      "kind",
      "position",
    )
    .all(),
);
const portfolioSections = computed(() => [
  {
    id: "lab-microsoft",
    title: "Contributions at Microsoft",
    items: (portfolio.value ?? [])
      .filter((item) => item.kind === "microsoft")
      .toSorted((a, b) => a.position - b.position),
  },
  {
    id: "lab-open-source",
    title: "Open Source",
    items: (portfolio.value ?? []).filter(
      (item) => item.kind === "open-source",
    ),
  },
]);
</script>

<style lang="scss">
.layout-lab {
  container-type: inline-size;
  margin-inline: auto;
  max-inline-size: 90rem;
  padding: var(--global-space-fluid-5);
}

.layout-lab__intro,
.layout-lab__summary {
  margin-inline: auto;
  max-inline-size: 65ch;
  text-align: center;
}

.layout-lab__heading,
.layout-lab__concept,
.layout-lab__section-title {
  margin-block: var(--global-space-fixed-3);
}

.layout-lab__copy,
.layout-lab__eyebrow,
.layout-lab__support {
  margin-block: var(--global-space-fixed-2);
}

.layout-lab__eyebrow {
  color: var(--global-accent-color);
  font-size: var(--global-font-size-1);
  font-weight: var(--global-font-weight-bold);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.layout-lab__controls {
  align-items: end;
  background: var(--global-content-background-color);
  border: var(--global-border-width-1) solid var(--global-border-color);
  border-radius: var(--global-border-radius-2);
  display: grid;
  gap: var(--global-space-fixed-3);
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  margin: var(--global-space-fixed-4) auto;
  max-inline-size: 48rem;
  padding: var(--global-space-fixed-5);
}

.layout-lab__label {
  display: grid;
  font-weight: var(--global-font-weight-bold);
  gap: var(--global-space-fixed-2);
}

.layout-lab__select {
  background: var(--global-background-color);
  border: var(--global-border-width-1) solid currentColor;
  border-radius: var(--global-border-radius-1);
  color: var(--global-body-color);
  inline-size: 100%;
  min-block-size: 2.75rem;
  padding: var(--global-space-fixed-3);
}

.layout-lab__support {
  font-size: var(--global-font-size-1);
}

.layout-lab__section {
  margin-block-start: var(--global-space-fluid-6);
}

.layout-lab__section-title {
  margin-block: var(--global-space-fixed-4);
  text-align: center;
}

.layout-lab__grid {
  --global-line-length-min: 0;

  display: grid;
  gap: var(--global-space-fluid-5);
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
  align-items: start;
}

.layout-lab__grid > .layout-lab__item {
  max-inline-size: none;
  min-inline-size: 0;
}

.layout-lab__grid--rail {
  grid-template-columns: minmax(0, 52rem);
  justify-content: center;
}

.layout-lab__grid--triptych,
.layout-lab__grid--compact {
  gap: var(--global-space-fixed-4);
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
}

.layout-lab__grid--compact {
  gap: var(--global-space-fixed-3);
}

.layout-lab__grid--container {
  grid-template-columns: minmax(0, 1fr);
}

@container (min-width: 45rem) {
  .layout-lab__grid--container {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@container (min-width: 75rem) {
  .layout-lab__grid--container,
  .layout-lab__grid--triptych {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 60rem) {
  .layout-lab__grid--feature,
  .layout-lab__grid--columns,
  .layout-lab__grid--alternating,
  .layout-lab__grid--framed {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .layout-lab__grid--bento,
  .layout-lab__grid--cascade {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .layout-lab__grid--feature > .layout-lab__item:first-child,
  .layout-lab__grid--alternating > .layout-lab__item:nth-child(3n),
  .layout-lab__grid--framed > .layout-lab__item:nth-child(-n + 2) {
    grid-column: 1 / -1;
  }

  .layout-lab__grid--bento > .layout-lab__item:nth-child(3n + 1),
  .layout-lab__grid--cascade > .layout-lab__item:nth-child(4n + 1) {
    grid-column: span 2;
  }

  .layout-lab__grid--stagger {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .layout-lab__grid--stagger > .layout-lab__item {
    grid-column: 1 / 6;
  }

  .layout-lab__grid--stagger > .layout-lab__item:nth-child(even) {
    grid-column: 2 / 7;
  }

  .layout-lab__grid--spotlight {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .layout-lab__grid--spotlight > .layout-lab__item:first-child {
    grid-column: span 2;
    grid-row: span 2;
  }
}

@supports (grid-template-rows: masonry) {
  .layout-lab__grid--masonry {
    grid-template-rows: masonry;
  }
}

@supports (grid-template-rows: subgrid) {
  @media (min-width: 60rem) {
    .layout-lab__grid--subgrid {
      align-items: stretch;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .layout-lab__grid--subgrid > .layout-lab__item {
      display: grid;
      grid-row: span 2;
      grid-template-rows: subgrid;
    }
  }
}

@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .layout-lab__grid--scroll > .layout-lab__item {
      animation: layout-lab-reveal linear both;
      animation-timeline: view();
      animation-range: entry 0% entry 45%;
    }

    @keyframes layout-lab-reveal {
      from {
        transform: translateY(1rem);
      }
      to {
        transform: translateY(0);
      }
    }
  }
}

.layout-lab__more {
  margin-block: var(--global-space-fluid-5);
  text-align: center;
}
</style>
