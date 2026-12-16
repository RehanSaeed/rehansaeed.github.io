<template>
  <div class="posts">
    <u-author compact :class="{ 'posts__author--home': page === 1 }" />
    <u-arrows class="posts__arrows" size="compact" />

    <div class="posts__items">
      <u-post-card
        data-view-transition-source
        :key="posts[0]!.id"
        :post="posts[0]!"
        priority />
      <u-card-shape-picker class="posts__shape-picker" />
      <u-post-card
        data-view-transition-source
        v-for="post of remainingPosts"
        :key="post.id"
        :post="post" />
    </div>

    <u-pager class="posts__pager" :page-info="pageInfo" />
  </div>
</template>

<script setup lang="ts">
import { nextUrl, previousUrl } from "~/framework/paging";

const postsPerPage = 10;

const props = defineProps({
  /** Page number to display. */ page: {
    type: Number,
    default: 1,
  },
});

const site = useAppConfig().site;

const { data } = await useAsyncData(`posts-page-${props.page}`, async () => {
  const published = () =>
    queryCollection("posts").where("published", "=", true);
  const [posts, totalItems] = await Promise.all([
    published()
      .order("date", "DESC")
      .skip((props.page - 1) * postsPerPage)
      .limit(postsPerPage)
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
    published().count(),
  ]);
  return { posts, totalItems };
});

const totalPages = Math.ceil((data.value?.totalItems ?? 0) / postsPerPage);
if (!data.value?.posts.length || props.page > totalPages) {
  throw createError({
    statusCode: 404,
    statusMessage: "Page Not Found",
    fatal: true,
  });
}

const posts = computed(() => data.value!.posts);
const remainingPosts = computed(() => posts.value.slice(1));
const pageInfo = {
  totalPages,
  currentPage: props.page,
  hasPreviousPage: props.page > 1,
  hasNextPage: props.page < totalPages,
};

const title = props.page === 1 ? "Blog" : `Blog - Page ${props.page}`;
const description =
  props.page === 1
    ? `Blog posts and more authored by ${site.author.name}.`
    : `Page ${props.page} of blog posts authored by ${site.author.name}.`;
const url = `${site.url}${props.page === 1 ? "/" : `/${props.page}/`}`;
useBlogOgImage(title);
useSchemaOrg([
  defineWebPage({ "@type": "CollectionPage", name: title }),
  defineItemList({
    itemListElement: posts.value.map((post) => ({
      name: post.title,
      url: site.url + post.permalink,
    })),
  }),
  ...(props.page > 1
    ? [
        defineBreadcrumb({
          itemListElement: [
            { name: "Blog", item: `${site.url}/` },
            { name: `Page ${props.page}`, item: url },
          ],
        }),
      ]
    : []),
]);

useHead({
  title,
  link: [
    { rel: "canonical", href: url },
    ...[{ rel: "next" as const, href: nextUrl(pageInfo, site.url) }].filter(
      (x) => x.href,
    ),
    ...[{ rel: "prev" as const, href: previousUrl(pageInfo, site.url) }].filter(
      (x) => x.href,
    ),
  ],
  meta: [
    { name: "description", content: description },
    { name: "author", content: site.author.name },
    // Open Graph
    { property: "og:title", content: title },
    { property: "og:url", content: url },
    { property: "og:description", content: description },
    { property: "og:locale", content: site.language.replace("-", "_") },
    { property: "og:site_name", content: site.name },
    { property: "og:type", content: "website" },
    { property: "fb:app_id", content: site.facebookAppId },
  ],
});
</script>

<style lang="scss">
@use "~/assets/style/abstracts/breakpoints";

.posts {
  display: grid;
  gap: 0;
  grid-template-columns: 1fr;
}

.posts__author--home {
  margin-block-start: -3.25rem;

  @include breakpoints.respond-above(xl) {
    margin-block-start: -2.25rem;
  }

  @media (min-width: 90em) {
    margin-block-start: -3rem;
  }
}

.posts > .posts__arrows {
  margin-inline: calc(var(--global-space-main) * -1);
  margin-block-start: var(--global-space-fixed-1);
}

.posts__items {
  display: grid;
  gap: var(--global-space-fluid-5);
  grid-template-columns: repeat(
    auto-fit,
    minmax(
      min(var(--global-space-content-min-width), 100%),
      var(--global-space-content-max-width)
    )
  );
  justify-content: center;
  margin-block-start: var(--global-space-fixed-5);
}

.posts__shape-picker {
  grid-column: 1 / -1;
}

.posts__items > .post-card {
  --post-card-image-gap: var(--global-space-fixed-3);
}

.posts__pager {
  justify-self: center;
  margin-block-start: var(--global-space-fluid-5);
}
</style>
