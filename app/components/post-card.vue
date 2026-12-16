<template>
  <u-card
    class="post-card"
    :data-post-permalink="post.permalink"
    :data-post-hero="post.heroImage"
    tag="article"
    compact
    hoverable
    focusable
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

@supports (border-shape: shape(from 0 0, line to 100% 100%, close)) {
  @media (forced-colors: none) {
    .post-card {
      --post-card-ticket-corner: var(--global-border-radius-2);
      --post-card-ticket-notch: var(--global-space-fixed-3);
      --post-card-ticket-notch-center: calc(
        100% - var(--post-card-ticket-corner) - 2 *
          var(--post-card-ticket-notch)
      );
      --post-card-ticket-shape: shape(
        from var(--post-card-ticket-corner) 0,
        hline to calc(100% - var(--post-card-ticket-corner)),
        arc to 100% var(--post-card-ticket-corner) of
          var(--post-card-ticket-corner) cw,
        vline to
          calc(
            var(--post-card-ticket-notch-center) - var(--post-card-ticket-notch)
          ),
        arc to 100%
          calc(
            var(--post-card-ticket-notch-center) + var(--post-card-ticket-notch)
          )
          of var(--post-card-ticket-notch) ccw,
        vline to calc(100% - var(--post-card-ticket-corner)),
        arc to calc(100% - var(--post-card-ticket-corner)) 100% of
          var(--post-card-ticket-corner) cw,
        hline to var(--post-card-ticket-corner),
        arc to 0 calc(100% - var(--post-card-ticket-corner)) of
          var(--post-card-ticket-corner) cw,
        vline to
          calc(
            var(--post-card-ticket-notch-center) + var(--post-card-ticket-notch)
          ),
        arc to 0
          calc(
            var(--post-card-ticket-notch-center) - var(--post-card-ticket-notch)
          )
          of var(--post-card-ticket-notch) ccw,
        vline to var(--post-card-ticket-corner),
        arc to var(--post-card-ticket-corner) 0 of
          var(--post-card-ticket-corner) cw,
        close
      );

      background: transparent;
      box-shadow: none;
      isolation: isolate;
    }

    .post-card::before,
    .post-card::after {
      border-shape: var(--post-card-ticket-shape);
      pointer-events: none;
    }

    .post-card::after {
      content: "";

      position: absolute;
      inset: 0;
      z-index: -1;

      background: var(--global-content-background-color);
      box-shadow: var(--global-shadow-1);
    }
  }
}

.post-card__header {
  border-radius: var(--global-border-radius-2) var(--global-border-radius-2) 0 0;
  corner-shape: squircle;
  margin-inline: calc(var(--card-space) * -1);
  margin-block-start: calc(var(--card-space) * -1);
  margin-block-end: var(--post-card-image-gap, var(--global-space-fluid-5));
  overflow: hidden;

  &:empty {
    display: none;
  }
}

.post-card__image {
  min-inline-size: 100%;
}

.post-card__title {
  margin-block-start: 0;
}

.post-card__title a::after {
  content: "";

  position: absolute;
  inset: 0;
}

.post-card__tags {
  margin-block-start: var(--global-space-fixed-4);
  position: relative;
  z-index: 1;
}
</style>
