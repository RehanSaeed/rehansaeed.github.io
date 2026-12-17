<template>
  <!-- Added webmention markup (See https://indiewebify.me/validate-h-card/?url=https%3A%2F%2Frehansaeed.com) -->
  <section
    class="author h-card"
    :class="{ 'author--compact': compact }"
    :aria-label="metadata.name">
    <div class="author__portrait">
      <NuxtPicture
        format="avif"
        :img-attrs="{ class: 'author__image u-photo' }"
        legacy-format="png"
        :alt="metadata.name"
        loading="eager"
        src="/images/author/Muhammad-Rehan-Saeed/Logo-192x192.png"
        width="120"
        sizes="120px"
        height="120" />
      <svg
        class="author__wink"
        viewBox="0 0 192 192"
        aria-hidden="true"
        focusable="false">
        <defs>
          <radialGradient :id="winkGradientId">
            <stop offset="0" stop-color="#d49a7b" />
            <stop offset="0.7" stop-color="#c88e71" />
            <stop offset="1" stop-color="#b77e64" />
          </radialGradient>
        </defs>
        <g class="author__eyelid">
          <path
            d="M98 90 Q99 85 106 85 Q113 84 115 89 Q114 95 106 95 Q100 95 98 90Z"
            :fill="`url(#${winkGradientId})`" />
          <path
            d="M99 90 Q106 94 113.5 89.5"
            fill="none"
            stroke="#644333"
            stroke-width="0.8"
            stroke-linecap="round" />
        </g>
      </svg>
    </div>

    <u-heading
      :id="props.headingId || metadata.name"
      class="author__site-title"
      link-class="u-url u-uid p-name"
      :level="headingLevel"
      size="1"
      :href="metadata.url"
      center
      >{{ metadata.name }}</u-heading
    >

    <p class="author__description p-note">{{ metadata.description }}</p>

    <u-social-links />
  </section>
</template>

<script setup lang="ts">
import type { PropType } from "vue";

defineOptions({ name: "u-author" });
const props = defineProps({
  /** Whether to use the shorter introduction on post indexes. */ compact: {
    type: Boolean,
    default: false,
  },
  /** Fragment identifier for the author heading. */ headingId: {
    type: String,
  },
  /** Semantic level of the author heading, independent of its visual size. */ headingLevel:
    {
      type: String as PropType<"1" | "2">,
      default: "1",
    },
});
const metadata = useAppConfig().site;
const winkGradientId = `${useId()}-wink-skin`;
</script>

<style lang="scss">
@use "sass:string";

@scope (.author) to (:scope .author) {
  :scope {
    --author-portrait-size: 7rem;

    display: grid;
    justify-items: center;
    padding-inline: var(--global-space-fluid-3);
  }

  .author__portrait {
    position: relative;
    border: var(--global-border-width-2) solid var(--global-title-color);
    border-radius: 100%;
    inline-size: var(--author-portrait-size);
    block-size: var(--author-portrait-size);
    margin-block-end: var(--global-space-fluid-3);
    transition: border-color var(--global-duration-3) ease-out;
  }

  .author__image {
    border-radius: 100%;
    inline-size: 100%;
    block-size: 100%;
  }

  .author__wink {
    position: absolute;
    inset: 0;
    inline-size: 100%;
    block-size: 100%;
    pointer-events: none;
  }

  .author__eyelid {
    transform-box: fill-box;
    transform-origin: center top;
    transform: scaleY(0);

    @media (prefers-reduced-motion: no-preference) {
      animation: author-wink 15s linear 15s infinite;
      // Pass-through support shipped in Sass 2.1.0; this project still uses
      // sass-embedded 1.108.2, so keep the workaround for now.
      // https://github.com/sass/sass/issues/4306
      animation-duration: string.unquote("random(12s, 18s)");
    }
  }

  @keyframes author-wink {
    0%,
    2.4%,
    100% {
      transform: scaleY(0);
    }

    0.8%,
    1.4% {
      transform: scaleY(1);
    }
  }

  :scope .author__site-title {
    font-size: var(--global-font-size-8);
    margin-block-end: 0;
  }

  .author__description {
    margin-block-start: 0;
    opacity: 0.8;
    text-align: center;
  }

  :where(:scope).author--compact {
    row-gap: var(--global-space-fixed-2);

    .author__portrait {
      margin-block-end: 0;
    }

    .author__site-title {
      margin-block-start: 0;
      margin-block-end: 0;
      line-height: 1.05;
    }

    .author__description {
      line-height: 1.4;
      margin-block-end: 0;
      min-inline-size: 0;
    }

    .social {
      column-gap: var(--global-space-fixed-3);
      row-gap: var(--global-space-fixed-3);
      margin-block-start: var(--global-space-fixed-2);
    }
  }

  @media print {
    :scope {
      display: none;
    }
  }
}
</style>
