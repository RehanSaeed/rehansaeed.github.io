<template>
  <div class="tags">
    <u-link-button
      v-for="tag of tags"
      :key="tag"
      class="tags__link"
      variant="tag"
      data-tag-transition-link
      :to="tagPath(tag)"
      ><span data-tag-transition-label>{{ tag }}</span></u-link-button
    >
  </div>
</template>

<script setup lang="ts">
import type { PropType } from "vue";
import { tagPath } from "#shared/utils/tag";

defineOptions({ name: "u-tags" });
defineProps({
  /** Tags associated with the content. */ tags: {
    required: true,
    type: Array as PropType<string[]>,
  },
});
</script>

<style lang="scss">
.tags {
  display: flex;
  gap: calc(var(--global-space-fixed-4) / 2);
  flex-wrap: wrap;
}

.tags__link:first-child {
  anchor-name: --card-ticket-first-tag;
}

.tags__link:last-child {
  anchor-name: --card-ticket-tag;
}

.tags__link:only-child {
  anchor-name: --card-ticket-first-tag, --card-ticket-tag;
}
</style>
