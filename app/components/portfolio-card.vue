<template>
  <u-card
    class="portfolio-card"
    :data-nuget-downloads="portfolio.nugetDownloads"
    tag="article"
    compact
    hoverable
    focusable
    :class="{ 'portfolio-card--adaptive': adaptive && portfolio.heroImage }">
    <figure class="portfolio-card__header">
      <NuxtPicture
        class="portfolio-card__picture"
        format="avif"
        :alt="portfolio.title"
        v-if="portfolio.heroImage"
        :img-attrs="{
          class: 'portfolio-card__image',
          fetchpriority: priority ? 'high' : undefined,
        }"
        :legacy-format="portfolio.heroImage.endsWith('.png') ? 'png' : 'jpg'"
        :src="portfolio.heroImage"
        :width="imageMeta.width"
        :height="imageMeta.height"
        :sizes="contentImageSizes"
        densities="x1 x2"
        :loading="priority ? 'eager' : 'lazy'" />
    </figure>
    <div class="portfolio-card__content">
      <u-heading
        :id="`portfolio-card-${portfolio.id}`"
        :to="portfolio.permalink"
        level="3"
        size="2"
        class="portfolio-card__title"
        >{{ portfolio.title }}</u-heading
      >
      <div
        v-if="portfolio.repository"
        class="portfolio-card__badges"
        role="group"
        :aria-label="`${portfolio.title} project statistics`">
        <div
          v-if="portfolio.nugetPackages.length"
          class="portfolio-card__nuget-badges">
          <u-tooltip
            v-for="pkg of portfolio.nugetPackages"
            :key="pkg.id"
            v-slot="{ trigger }"
            :text="`${pkg.id}: ${pkg.downloads.toLocaleString('en-GB')} total NuGet downloads at last build`">
            <a
              v-bind="trigger"
              class="portfolio-card__nuget"
              :data-downloads="pkg.downloads"
              :href="`https://www.nuget.org/packages/${pkg.id}`">
              <img
                class="portfolio-card__badge portfolio-card__downloads"
                :alt="`${pkg.id}: ${pkg.downloads} total NuGet downloads at last build`"
                height="30"
                width="200"
                loading="lazy"
                :src="`https://img.shields.io/nuget/dt/${pkg.id}?style=social&logo=nuget&label=${encodeURIComponent(pkg.id)}`" />
            </a>
          </u-tooltip>
        </div>
        <div class="portfolio-card__github">
          <u-tooltip
            v-slot="{ trigger }"
            :text="`View ${portfolio.title} stargazers on GitHub`">
            <a v-bind="trigger" :href="`${portfolio.permalink}/stargazers`">
              <img
                class="portfolio-card__badge portfolio-card__stars"
                :alt="`${portfolio.title}: ${portfolio.stars} GitHub stars at last build`"
                height="30"
                width="135"
                loading="lazy"
                :src="`https://img.shields.io/github/stars/${portfolio.repository}?style=social`" />
            </a>
          </u-tooltip>
          <u-tooltip
            v-slot="{ trigger }"
            :text="`View ${portfolio.title} forks on GitHub`">
            <a v-bind="trigger" :href="`${portfolio.permalink}/forks`">
              <img
                class="portfolio-card__badge portfolio-card__forks"
                :alt="`${portfolio.title}: ${portfolio.forks} GitHub forks at last build`"
                height="30"
                width="135"
                loading="lazy"
                :src="`https://img.shields.io/github/forks/${portfolio.repository}?style=social`" />
            </a>
          </u-tooltip>
        </div>
      </div>
      <p class="portfolio-card__description">{{ portfolio.description }}</p>

      <u-tags
        v-if="portfolio.tags"
        class="portfolio-card__tags"
        :tags="portfolio.tags" />
    </div>
  </u-card>
</template>

<script setup lang="ts">
import { computed, type PropType } from "vue";
import type { PortfolioCollectionItem } from "@nuxt/content";
import { getImageMetadata } from "~/framework/images";
import { contentImageSizes } from "#shared/utils/images";

defineOptions({ name: "u-portfolio-card" });
const props = defineProps({
  /** Adapt to a horizontal layout when the containing card is wide enough. */ adaptive:
    {
      type: Boolean,
      default: false,
    },
  /** Prioritize above-fold portfolio images. */ priority: {
    type: Boolean,
    default: false,
  },
  /** Portfolio entry to display. */ portfolio: {
    required: true,
    type: Object as PropType<
      Pick<
        PortfolioCollectionItem,
        | "id"
        | "title"
        | "description"
        | "heroImage"
        | "permalink"
        | "tags"
        | "repository"
        | "stars"
        | "forks"
        | "nugetPackages"
        | "nugetDownloads"
      >
    >,
  },
});
const imageMeta = computed(() => getImageMetadata(props.portfolio.heroImage));
</script>

<style lang="scss">
.portfolio-card {
  position: relative;
}

.portfolio-card__header {
  border-radius: var(--global-border-radius-2) var(--global-border-radius-2) 0 0;
  corner-shape: squircle;
  margin-inline: calc(var(--card-space) * -1);
  margin-block-start: calc(var(--card-space) * -1);
  margin-block-end: var(--global-space-fluid-5);
  overflow: hidden;

  &:empty {
    display: none;
  }
}

.portfolio-card__image {
  min-inline-size: 100%;
}

.portfolio-card__content {
  display: grid;
  gap: var(--global-space-fixed-4);
  grid-template-columns: minmax(0, 1fr);
}

.portfolio-card__title,
.portfolio-card__description {
  margin-block: 0;
}

.portfolio-card__title a::after {
  content: "";

  position: absolute;
  inset: 0;
}

.portfolio-card__badges {
  display: flex;
  flex-direction: column;
  gap: var(--global-space-fixed-4);
  position: relative;
  z-index: 1;
}

.portfolio-card__github,
.portfolio-card__nuget-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--global-space-fixed-3);
}

.portfolio-card__github a,
.portfolio-card__nuget {
  display: flex;
  flex: 0 1 auto;
  min-inline-size: 0;
  max-inline-size: 100%;
}

.portfolio-card__badge {
  display: block;
  block-size: 30px;
  inline-size: auto;
  max-inline-size: 100%;
  object-fit: contain;
  object-position: left;
}

.portfolio-card__tags {
  margin-block-start: 0;
  position: relative;
  z-index: 1;
}

@container (min-width: 40rem) {
  .portfolio-card--adaptive {
    align-items: start;
    column-gap: var(--global-space-fixed-5);
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  }

  .portfolio-card--adaptive .portfolio-card__header {
    align-self: stretch;
    border-start-end-radius: 0;
    border-end-start-radius: var(--global-border-radius-2);
    margin-block: calc(var(--card-space) * -1);
    margin-inline-end: 0;
  }

  .portfolio-card--adaptive .portfolio-card__picture {
    block-size: 100%;
    display: block;
  }

  .portfolio-card--adaptive .portfolio-card__image {
    block-size: 100%;
    object-fit: cover;
  }
}
</style>
