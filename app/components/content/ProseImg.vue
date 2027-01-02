<template>
  <span class="prose-image">
    <NuxtPicture
      format="avif"
      v-if="getAvifSource(src)"
      :legacy-format="src.endsWith('.png') ? 'png' : 'jpg'"
      :src="src"
      :alt="alt"
      :width="width"
      :height="height"
      :sizes="sizes"
      densities="x1 x2"
      loading="lazy"
      :img-attrs="{ class: 'prose-image__image' }" />
    <NuxtImg
      v-else
      class="prose-image__image"
      :src="src"
      :alt="alt"
      :width="width"
      :height="height"
      :sizes="sizes"
      densities="x1 x2"
      loading="lazy" />
  </span>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { contentImageSizes, getAvifSource } from "#shared/utils/images";

const props = defineProps<{
  /** Source URL of the image. */ src: string;
  /** Alternative text describing the image; empty for decorative images. */ alt?: string;
  /** Image width in pixels. */ width?: number | string;
  /** Image height in pixels. */ height?: number | string;
}>();

const sizes = computed(() => {
  const width = Number(props.width);
  return width > 0 && width < 1280 ? `${width}px` : contentImageSizes;
});
</script>

<style lang="scss" scoped>
// Bleed into the article's padding to match the expanded hero image area.
.prose-image {
  display: grid;
  justify-items: center;
  inline-size: calc(100% + (2 * var(--global-space-fluid-6)));
  margin-inline: var(--global-space-fluid--6);

  // Public presentation hooks for the containing gallery's visual effects.
  opacity: var(--prose-image-opacity, 1);
  transform: var(--prose-image-transform, none);
}

.prose-image :deep(.prose-image__image) {
  // Keep HTML dimensions instead of the global full-width default.
  inline-size: revert-layer;
  margin-inline: auto;
  max-inline-size: 100%;
}
</style>
