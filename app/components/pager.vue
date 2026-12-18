<template>
  <div class="pager">
    <u-link-button
      v-if="pageInfo.hasPreviousPage"
      class="pager__previous-button"
      variant="icon"
      label="Previous page"
      :to="previousUrl">
      <u-icon
        class="pager__icon"
        name="fa-solid:arrow-left"
        aria-hidden="true" />
    </u-link-button>

    <p class="pager__info">
      <strong
        >Page {{ pageInfo.currentPage }} of {{ pageInfo.totalPages }}</strong
      >
    </p>

    <u-link-button
      v-if="pageInfo.hasNextPage"
      class="pager__next-button"
      variant="icon"
      label="Next page"
      :to="nextUrl">
      <u-icon
        class="pager__icon"
        name="fa-solid:arrow-right"
        aria-hidden="true" />
    </u-link-button>
  </div>
</template>

<script setup lang="ts">
import { computed, type PropType } from "vue";
import type { IPageInfo } from "~/framework/paging";
import {
  previousUrl as getPreviousUrl,
  nextUrl as getNextUrl,
} from "~/framework/paging";

defineOptions({ name: "BlogPager" });
const props = defineProps({
  /** Pagination metadata for the current page. */ pageInfo: {
    required: true,
    type: Object as PropType<IPageInfo>,
  },
});
const previousUrl = computed(() => getPreviousUrl(props.pageInfo));
const nextUrl = computed(() => getNextUrl(props.pageInfo));
</script>

<style lang="scss">
@scope (.pager) to (:scope .pager) {
  :scope {
    display: grid;
    align-items: center;
    gap: var(--global-space-fluid-4);
    grid-template-areas: "previous info next";
    grid-template-columns: 1fr auto 1fr;

    text-align: center;
  }

  .pager__info {
    grid-area: info;
    margin-block-end: 0;
    min-inline-size: 0;
  }

  .pager__previous-button {
    grid-area: previous;
  }

  .pager__next-button {
    grid-area: next;
  }
}
</style>
