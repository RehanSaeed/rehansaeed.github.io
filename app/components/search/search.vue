<template>
  <section
    class="search"
    :class="{ 'search--feedback': searchStatus !== 'results' }"
    aria-label="site">
    <form class="search__form" role="search" @submit.prevent>
      <label class="search__label" :for="inputId">Search</label>
      <!-- Opening search deliberately moves focus to its input. -->
      <!-- eslint-disable vuejs-accessibility/no-autofocus -->
      <input
        class="search__input"
        :id="inputId"
        autofocus
        v-model="searchTerm"
        placeholder="Search"
        inputmode="search"
        type="search"
        @keydown.esc="onEscape" />
      <!-- eslint-enable vuejs-accessibility/no-autofocus -->
    </form>
    <u-search-feedback
      :search-term="searchTerm"
      :status="searchStatus"
      :minimum-search-term-length="minimumSearchTermLength"
      @retry="retrySearch" />
    <div
      class="search__results"
      v-search-highlights="{
        term: searchTerm,
        isOpen,
        results: searchResults,
      }">
      <u-search-result
        v-for="searchResult of searchResults"
        :key="searchResult.id"
        :searchResult="searchResult"
        @selected="onSelected" />
    </div>
  </section>
</template>

<script lang="ts">
import {
  onMounted,
  ref,
  useId,
  watch,
  type DirectiveBinding,
  type ObjectDirective,
} from "vue";
import type { Document, Encoder } from "flexsearch";
import { z } from "zod";
import {
  searchDocumentSchema,
  type SearchDocument,
} from "#shared/utils/search";

const minimumSearchTermLength = 2;
const resultLimit = 8;
let indexPromise: Promise<Document<SearchDocument>> | undefined;
let encoder: Encoder | undefined;
const highlightName = "search-result-match";
const highlightRanges = new Map<HTMLElement, Range[]>();
type SearchHighlightBinding = {
  term: string;
  isOpen: boolean;
  results: SearchDocument[];
};

const supportsHighlights = () =>
  typeof Highlight !== "undefined" &&
  typeof CSS !== "undefined" &&
  typeof CSS.highlights !== "undefined";

const updateHighlightRegistry = () => {
  if (!supportsHighlights()) {
    return;
  }
  const highlight = new Highlight(
    ...Array.from(highlightRanges.values()).flat(),
  );
  if (highlight.size) {
    CSS.highlights.set(highlightName, highlight);
  } else {
    CSS.highlights.delete(highlightName);
  }
};

const updateHighlights = (
  element: HTMLElement,
  binding: DirectiveBinding<SearchHighlightBinding>,
) => {
  const ranges: Range[] = [];
  if (binding.value.isOpen && encoder && supportsHighlights()) {
    const terms = encoder.encode(binding.value.term);
    const literalTerms = binding.value.term.match(/[\p{L}\p{N}\p{M}]+/gu) ?? [];
    const literalExpressions = literalTerms.map(
      (term) => new RegExp(`^${term}`, "iu"),
    );
    for (const target of element.querySelectorAll(
      ".search-result__title, .search-result__description",
    )) {
      const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        for (const word of (node.textContent ?? "").matchAll(
          /[\p{L}\p{N}\p{M}]+/gu,
        )) {
          const literal = literalExpressions
            .map((expression) => expression.exec(word[0])?.[0])
            .filter((match): match is string => match !== undefined)
            .sort((a, b) => b.length - a.length)[0];
          const encoded = encoder.encode(word[0]);
          if (
            literal ||
            encoded.some((value) =>
              terms.some((term) => value.startsWith(term)),
            )
          ) {
            const range = document.createRange();
            range.setStart(node, word.index);
            range.setEnd(
              node,
              word.index + (literal?.length ?? word[0].length),
            );
            ranges.push(range);
          }
        }
        node = walker.nextNode();
      }
    }
  }
  if (ranges.length) {
    highlightRanges.set(element, ranges);
  } else {
    highlightRanges.delete(element);
  }
  updateHighlightRegistry();
};

const vSearchHighlights: ObjectDirective<HTMLElement, SearchHighlightBinding> =
  {
    mounted: updateHighlights,
    updated: updateHighlights,
    beforeUnmount: (element) => {
      highlightRanges.delete(element);
      updateHighlightRegistry();
    },
  };

// Downloads the prerendered /flexsearch.json once and builds the index in the browser.
const loadIndex = () => {
  indexPromise ??= Promise.all([
    $fetch<unknown>("/flexsearch.json"),
    import("flexsearch"),
  ])
    .then(([response, { Document, Encoder }]) => {
      const documents = z.array(searchDocumentSchema).parse(response);
      encoder = new Encoder();
      const index = new Document<SearchDocument>({
        tokenize: "forward",
        document: {
          id: "id",
          index: ["title", "description"],
          store: true,
        },
      });
      for (const document of documents) {
        index.add(document);
      }
      return index;
    })
    .catch((error: unknown) => {
      indexPromise = undefined;
      throw error;
    });
  return indexPromise;
};
</script>

<script setup lang="ts">
defineOptions({ name: "u-search" });
const emit = defineEmits<{
  dismiss: [];
  selected: [searchTerm: string, permalink: string];
}>();
const props = defineProps({
  /** Whether the search or dialog is open. */ isOpen: {
    type: Boolean,
  },
  /** Initial search term supplied when opening search. */ search: {
    type: String,
  },
});
const { polite: announceResults } = useAnnouncer();
const inputId = `site-search-${useId()}`;
const route = useRoute();
const searchTerm = ref("");
const searchResults = ref<SearchDocument[]>([]);
const searchStatus = ref<"idle" | "loading" | "results" | "empty" | "error">(
  "idle",
);
let searchRequest = 0;

const onEscape = (event: KeyboardEvent) => {
  if (event.isComposing) {
    return;
  }
  // Prevent the native search input from clearing its value instead of closing.
  event.preventDefault();
  emit("dismiss");
};
const onSelected = (permalink: string) => {
  emit("selected", searchTerm.value, permalink);
};
const updateSearchResults = async () => {
  const term = searchTerm.value;
  const request = ++searchRequest;
  searchResults.value = [];
  if (term.length < minimumSearchTermLength) {
    searchStatus.value = "idle";
    return;
  }

  searchStatus.value = "loading";
  try {
    const index = await loadIndex();
    if (request !== searchRequest) {
      return;
    }

    // The limit applies per field, so the merged results are limited again.
    searchResults.value = index
      .search(term, { limit: resultLimit, enrich: true, merge: true })
      .slice(0, resultLimit)
      .map((result) => {
        if (!result.doc) {
          throw new Error("The search index returned a missing document");
        }
        return result.doc;
      });
    searchStatus.value = searchResults.value.length ? "results" : "empty";
    if (searchResults.value.length) {
      announceResults(
        `${searchResults.value.length} search ${searchResults.value.length === 1 ? "result" : "results"}.`,
      );
    }
  } catch (error) {
    console.error(error);
    if (request === searchRequest) {
      searchStatus.value = "error";
    }
  }
};
const retrySearch = () => {
  document.getElementById(inputId)?.focus();
  void updateSearchResults();
};
// Query-only hydration updates must not clear a deep-linked search term.
watch(
  () => route.path,
  () => {
    searchTerm.value = "";
  },
);
watch(searchTerm, () => {
  void updateSearchResults();
});
watch(
  () => props.isOpen,
  (isOpen) => {
    if (isOpen) {
      void loadIndex().catch((error: unknown) => {
        console.error("Unable to load the search index", error);
      });
    }
  },
);
onMounted(() => {
  if (props.search) {
    searchTerm.value = props.search;
  }
});
</script>

<style lang="scss">
@use "~/assets/style/abstracts/visually-hidden";

.search {
  display: grid;
  align-content: start;
  gap: var(--global-space-fixed-5);
}

.search--feedback {
  align-content: stretch;
  grid-template-rows: auto 1fr;

  .search__feedback {
    align-self: center;
  }

  .search__results {
    display: none;
  }
}

.search__form {
  display: grid;
}
.search__label {
  @include visually-hidden.visually-hidden();
}
.search__input {
  font-size: var(--global-font-size-5);
}

.search__results {
  display: grid;
  gap: var(--global-space-fixed-5);
  grid-template-columns: minmax(0, 1fr);

  overflow-y: auto; // Remove when browser support is good enough.
  overflow-block: auto;
}
</style>
