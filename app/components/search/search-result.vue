<template>
  <article
    ref="resultElement"
    class="search-result"
    :data-view-transition-source="
      searchResult.index === 'post' ? '' : undefined
    "
    :data-post-permalink="searchResult.permalink"
    :data-post-hero="searchResult.heroImage">
    <NuxtLink
      :to="searchResult.permalink"
      class="search-result__link"
      data-view-transition-link
      @click.capture="onSelected">
      <picture v-if="searchResult.heroImage" class="search-result__picture">
        <source v-if="avifSource" type="image/avif" :srcset="avifSource" />
        <img
          class="search-result__image"
          data-view-transition-image
          alt=""
          loading="lazy"
          :src="searchResult.heroImage" />
      </picture>
      <u-heading
        :id="`search-result-${searchResult.id}`"
        class="search-result__title"
        level="3"
        >{{ searchResult.title }}</u-heading
      >
      <p class="search-result__description">
        {{ searchResult.description }}
      </p>
    </NuxtLink>
  </article>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
} from "vue";
import { getAvifSource } from "#shared/utils/images";
import type { SearchDocument } from "#shared/utils/search";

defineOptions({ name: "u-search-result" });
const emit = defineEmits<{ selected: [permalink: string] }>();
const props = defineProps({
  /** Current query used to highlight literal matches in the result. */ search:
    {
      type: String,
      required: true,
    },
  /** Indexed content entry to display as a search result. */ searchResult: {
    type: Object as PropType<SearchDocument>,
    required: true,
  },
});
const resultElement = ref<HTMLElement | null>(null);
const highlightOwner = Symbol("search-result");
const avifSource = computed(() => getAvifSource(props.searchResult.heroImage));
const updateHighlights = () => {
  const term = props.search.trim();
  const ranges: Range[] = [];
  if (term) {
    const expression = new RegExp(
      term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "giu",
    );
    for (const element of resultElement.value?.querySelectorAll(
      ".search-result__title, .search-result__description",
    ) ?? []) {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        const text = node.textContent ?? "";
        expression.lastIndex = 0;
        let match = expression.exec(text);
        while (match) {
          const range = document.createRange();
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          ranges.push(range);
          match = expression.exec(text);
        }
        node = walker.nextNode();
      }
    }
  }
  setSearchHighlightRanges(highlightOwner, ranges);
};
const onSelected = (event: MouseEvent) => {
  const link = event.currentTarget;
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    !(link instanceof HTMLAnchorElement) ||
    link.hasAttribute("download") ||
    (link.target && link.target !== "_self")
  ) {
    return;
  }
  emit("selected", props.searchResult.permalink);
};
watch(
  [
    () => props.search,
    () => props.searchResult.title,
    () => props.searchResult.description,
  ],
  updateHighlights,
  { flush: "post" },
);
onMounted(updateHighlights);
onBeforeUnmount(() => removeSearchHighlightRanges(highlightOwner));
</script>

<script lang="ts">
const searchHighlightName = "search-result-match";
const searchHighlightRanges = new Map<symbol, Range[]>();

const updateSearchHighlight = () => {
  if (
    typeof CSS === "undefined" ||
    !CSS.highlights ||
    typeof Highlight === "undefined"
  ) {
    return;
  }
  const highlight = new Highlight(
    ...Array.from(searchHighlightRanges.values()).flat(),
  );
  if (highlight.size) {
    CSS.highlights.set(searchHighlightName, highlight);
  } else {
    CSS.highlights.delete(searchHighlightName);
  }
};

const setSearchHighlightRanges = (owner: symbol, ranges: Range[]) => {
  searchHighlightRanges.set(owner, ranges);
  updateSearchHighlight();
};

const removeSearchHighlightRanges = (owner: symbol) => {
  searchHighlightRanges.delete(owner);
  updateSearchHighlight();
};
</script>

<style lang="scss">
::highlight(search-result-match) {
  color: var(--global-title-color);
  background-color: var(--global-alternate-accent-color);
}

.search-result__link {
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-areas:
    "image title"
    "image description";
  text-decoration: none;
}
.search-result__picture {
  grid-area: image;
  margin-inline-end: var(--global-space-fixed-5);
}
.search-result__image {
  border: var(--global-border-width-2) solid var(--global-border-color);
  border-radius: var(--global-border-radius-1);
  corner-shape: squircle;
  min-inline-size: 8rem;
  inline-size: 8rem;
}
.search-result__title {
  grid-area: title;
  color: var(--global-title-color);
  font-size: var(--global-font-size-3);
  margin: 0;
}
.search-result__description {
  grid-area: description;
  color: var(--global-body-color);
  font-size: var(--global-font-size-1);
  margin: 0;
}
</style>
