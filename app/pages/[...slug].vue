<template>
  <div
    class="post-page h-entry"
    data-view-transition-destination
    :data-post-permalink="post.permalink"
    :data-post-hero="post.heroImage">
    <div class="post-page__title-container">
      <u-heading
        data-view-transition-heading
        :id="titleId"
        class="post-page__title p-name u-url"
        level="1"
        tabindex="-1"
        center
        :to="post.permalink"
        >{{ title }}</u-heading
      >
      <u-post-meta :meta="post" />
    </div>

    <u-arrows class="post-page__arrows" />

    <u-post class="post-page__content" :post="post" />

    <u-post-navigation v-if="post.published" :permalink="post.permalink" />

    <u-webmentions class="post-page__webmentions" :url="url" />

    <u-comments
      class="post-page__comments"
      :title="title"
      :snapshot="post.comments" />
  </div>
</template>

<script setup lang="ts">
import { getSchemaImageObject } from "~/framework/images";
import { pageHeadingId } from "#shared/utils/headings";

const site = useAppConfig().site;
const route = useRoute();
// Drafts are routed too; they are only left out of listings and feeds.
const permalink = route.path.endsWith("/") ? route.path : `${route.path}/`;

const { data } = await useAsyncData(`post-${permalink}`, () =>
  queryCollection("posts")
    .where("permalink", "=", permalink)
    .select(
      "id",
      "title",
      "author",
      "body",
      "comments",
      "tableOfContents",
      "date",
      "dateModified",
      "description",
      "extension",
      "headings",
      "heroImage",
      "meta",
      "path",
      "permalink",
      "published",
      "stem",
      "tags",
      "timeToRead",
    )
    .first(),
);
if (!data.value) {
  throw createError({
    status: 404,
    statusText: "Page Not Found",
    fatal: true,
  });
}

const post = computed(() => data.value!);
const title = post.value.title;
const titleId = pageHeadingId(title, post.value.body.value);
const description = post.value.description;
const author = post.value.author;
const date = post.value.date;
const dateModified = post.value.dateModified ?? date;
const image = site.url + post.value.heroImage;
const url = site.url + post.value.permalink;
const tags = post.value.tags;
const headings = post.value.headings ?? [];

useBlogOgImage(title, post.value.heroImage, author);
useRobotsRule(post.value.published ? true : "noindex, follow");
useSchemaOrg([
  defineArticle({
    "@id": `${url}#article`,
    headline: title,
    description,
    keywords: tags,
    url,
    image: [getSchemaImageObject(image)],
    datePublished: date,
    dateModified,
    author: { "@id": `${site.url}/#identity` },
    publisher: { "@id": `${site.url}/#publisher` },
  }),
  defineBreadcrumb({
    itemListElement: [
      { name: "Blog", item: site.url + "/" },
      { name: title, item: url },
    ],
  }),
]);

useHead({
  title,
  link: [{ rel: "canonical", href: url }],
  meta: [
    { name: "description", content: description },
    { name: "author", content: author },
    { name: "keywords", content: tags.join(",") },
    // Open Graph
    { property: "og:title", content: title },
    { property: "og:url", content: url },
    { property: "og:description", content: description },
    { property: "og:locale", content: site.language.replace("-", "_") },
    { property: "og:site_name", content: site.name },
    { property: "og:type", content: "article" },
    { property: "article:published_time", content: date },
    ...[dateModified]
      .filter((x) => x)
      .map((x) => ({ property: "article:modified_time", content: x })),
    { property: "article:author", content: `${site.url}/about/` },
    // One tag per heading, split apart by plugins/article-sections.ts.
    ...[headings.map((x) => x.value).join("\n")]
      .filter((x) => x)
      .map((x) => ({ property: "article:section", content: x })),
    ...tags.map((x) => ({
      property: "article:tag",
      content: x,
    })),
    { property: "fb:app_id", content: site.facebookAppId },
  ],
});
</script>

<style lang="scss">
@scope (.post-page) to (:scope .post-page) {
  :scope {
    display: grid;
    row-gap: var(--global-space-fluid-5);
    grid-template-columns:
      [full-start] minmax(0, 1fr) [content-start] minmax(
        var(--global-space-content-min-width),
        var(--global-space-content-max-width)
      )
      [content-end] minmax(0, 1fr) [full-end];

    > * {
      grid-column: content;
    }
  }

  .post-page__title-container {
    display: grid;
    justify-items: center;
    margin: 0 auto;
    padding-block-start: var(--global-space-fluid-5);
    text-align: center;
  }

  .post-page__title {
    line-height: var(--global-line-height-1);
    overflow-wrap: anywhere;
  }

  .post-page__arrows {
    grid-column: full;
    margin-inline: calc(var(--global-space-main) * -1);
  }
}
</style>
