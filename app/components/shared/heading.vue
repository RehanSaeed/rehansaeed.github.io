<template>
  <Component
    class="heading"
    :is="headingTag"
    :id="idInternal"
    :class="[sizeClass, { 'heading--center': center }]">
    <Component
      v-if="hasLink"
      :is="linkTag"
      class="heading__link"
      :class="linkClass"
      :href="href"
      :rel="rel"
      :to="to"
      v-bind="to ? { prefetchOn } : {}">
      <slot />
    </Component>
    <slot v-else />
  </Component>
</template>

<script setup lang="ts">
import { computed, type PropType } from "vue";
import type { NuxtLinkProps } from "#app";
import { NuxtLink } from "#components";
import { headingId } from "#shared/utils/headings";

defineOptions({ name: "u-heading" });
const props = defineProps({
  /** Identifier used for the heading and its fragment link. */ id: {
    required: true,
    type: String,
  },
  /** Semantic heading level. */ level: {
    default: "1",
    type: String,
  },
  /** Visual heading size, independent of its semantic level. */ size: {
    default: null,
    type: String,
  },
  /** URL used for the link. */ href: {
    type: String,
  },
  /** Relationship attributes applied to the link. */ rel: {
    type: String,
  },
  /** Internal route used for navigation. */ to: {
    type: String,
  },
  /** Internal link prefetch trigger; defaults to Nuxt behaviour. */ prefetchOn:
    {
      type: [String, Object] as PropType<NuxtLinkProps["prefetchOn"]>,
    },
  /** Whether to centre the heading. */ center: {
    default: false,
    type: Boolean,
  },
  /** Additional CSS classes applied to the heading link. */ linkClass: {
    type: String,
  },
});
const idInternal = computed(() => headingId(props.id));
const hasLink = computed(() => props.to || props.href);
const headingTag = computed(() => `h${props.level}`);
const sizeClass = computed(() => `heading--${props.size || props.level}`);
const linkTag = computed(() =>
  hasLink.value ? (props.to ? NuxtLink : "a") : "span",
);
</script>

<style lang="scss">
@scope (.heading) to (:scope .heading) {
  .heading__link {
    animation: none;
    color: var(--global-title-color);
    opacity: 1;
    text-decoration: none;

    &:hover,
    &:focus,
    &:active {
      color: var(--global-title-color);
      opacity: 0.7;
    }

    &:visited {
      color: var(--global-title-color);
    }
  }

  :where(:scope).heading--1 {
    font-size: var(--global-font-size-7);
    margin-block-start: 0;
  }

  :where(:scope).heading--2 {
    font-size: var(--global-font-size-6);
  }

  :where(:scope).heading--3 {
    font-size: var(--global-font-size-5);
  }

  :where(:scope).heading--4 {
    font-size: var(--global-font-size-4);
  }

  :where(:scope).heading--5 {
    font-size: var(--global-font-size-3);
  }

  :where(:scope).heading--6 {
    font-size: var(--global-font-size-2);
  }

  :where(:scope).heading--7 {
    font-size: var(--global-font-size-1);
  }

  :where(:scope).heading--center {
    margin-inline: auto;
    text-align: center;
  }
}
</style>
