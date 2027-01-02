<template>
  <u-card
    class="post-card"
    :data-post-permalink="post.permalink"
    :data-post-hero="post.heroImage"
    tag="article"
    compact
    hoverable
    focusable
    ticket
    :class="{ 'post-card--has-poster': post.poster }">
    <div class="post-card__header">
      <NuxtPicture
        format="avif"
        v-if="post.heroImage && imageMeta"
        :img-attrs="{
          class: 'post-card__image',
          'data-view-transition-image': '',
          fetchpriority: priority ? 'high' : undefined,
        }"
        :legacy-format="post.heroImage.endsWith('.png') ? 'png' : 'jpg'"
        :alt="imageMeta.alt"
        :src="post.heroImage"
        :width="imageMeta.width"
        :height="imageMeta.height"
        :sizes="contentImageSizes"
        densities="x1 x2"
        :loading="priority ? 'eager' : 'lazy'" />
    </div>
    <div class="post-card__content">
      <u-heading
        data-view-transition-link
        class="post-card__title"
        :id="`post-card-${post.id}`"
        :to="post.permalink"
        prefetch-on="interaction"
        level="2"
        >{{ post.title }}</u-heading
      >
      <p class="post-card__description">{{ post.description }}</p>

      <u-post-meta class="post-card__meta" :meta="post" />
      <u-tags v-if="post.tags" class="post-card__tags" :tags="post.tags" />
    </div>
  </u-card>
</template>

<script setup lang="ts">
import { computed, type PropType } from "vue";
import type { PostsCollectionItem } from "@nuxt/content";
import { getImageMetadata } from "~/framework/images";
import { contentImageSizes } from "#shared/utils/images";

defineOptions({ name: "u-post-card" });
const props = defineProps({
  /** Whether to load the post's hero image eagerly. */ priority: {
    type: Boolean,
    default: false,
  },
  /** Post metadata used to render this component. */ post: {
    type: Object as PropType<
      Pick<
        PostsCollectionItem,
        | "id"
        | "title"
        | "description"
        | "date"
        | "dateModified"
        | "timeToRead"
        | "permalink"
      > &
        Partial<Pick<PostsCollectionItem, "heroImage" | "tags">> & {
          /** Optional poster associated with the post. */
          poster?: string;
        }
    >,
    required: true,
  },
});
const imageMeta = computed(() =>
  props.post.heroImage ? getImageMetadata(props.post.heroImage) : undefined,
);
</script>

<style lang="scss">
.post-card {
  position: relative;
}

.post-card,
.post-card__content {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr;
}

.post-card__header {
  border-radius: var(--global-border-radius-2) var(--global-border-radius-2) 0 0;
  corner-shape: squircle;
  margin-inline: calc(var(--card-space) * -1);
  margin-block-start: calc(var(--card-space) * -1);
  margin-block-end: var(--card-space);
  overflow: hidden;

  &:empty {
    display: none;
  }
}

.post-card__image {
  min-inline-size: 100%;
}

// Trimmed text makes the gaps match the visible space between cap heights and
// baselines. The description row absorbs any extra height in stretched cards.
.post-card__content {
  // Keep the content in the flexible row even when the header is hidden.
  grid-row: 2;
  gap: var(--global-space-fixed-5);
}

.post-card__title,
.post-card__description {
  margin-block: 0;
}

.post-card__title,
.post-card__description,
.post-card__meta {
  text-box: trim-both cap alphabetic;
}

.post-card__title a::after {
  content: "";

  position: absolute;
  inset: 0;
}

.post-card__tags {
  position: relative;
  z-index: 1;
}
</style>
