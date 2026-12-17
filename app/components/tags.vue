<template>
  <div class="tags" ref="tagsElement">
    <u-link-button
      v-for="(tag, index) of tags"
      :key="tag"
      class="tags__link"
      :class="{ 'tags__link--second-row': index === secondRowIndex }"
      variant="tag"
      data-tag-transition-link
      :to="tagPath(tag)"
      ><span data-tag-transition-label>{{ tag }}</span></u-link-button
    >
  </div>
</template>

<script setup lang="ts">
import {
  onMounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
  type PropType,
} from "vue";
import { tagPath } from "#shared/utils/tag";

defineOptions({ name: "u-tags" });
const props = defineProps({
  /** Tags associated with the content. */ tags: {
    required: true,
    type: Array as PropType<string[]>,
  },
  /** Whether to locate tag rows for a ticket-shaped card. */ ticket: {
    type: Boolean,
  },
});

const tagsElement = useTemplateRef<HTMLDivElement>("tagsElement");
const observedElements = shallowRef<HTMLElement[]>([]);
const secondRowIndex = ref(-1);
let supportsTicketAnchors = false;

const observeTags = () => {
  const element = tagsElement.value;
  observedElements.value =
    supportsTicketAnchors && props.ticket && element
      ? [element, ...element.querySelectorAll<HTMLElement>(".tags__link")]
      : [];
  secondRowIndex.value = -1;
};

onMounted(() => {
  supportsTicketAnchors =
    CSS.supports("border-shape", "shape(from 0 0, line to 100% 100%, close)") &&
    CSS.supports("anchor-scope", "--card-ticket-first-tag") &&
    CSS.supports("inset-block-start", "anchor(--card-ticket-first-tag center)");
  observeTags();
});
watch(() => [props.ticket, ...props.tags], observeTags, { flush: "post" });
useResizeObserver(observedElements, () => {
  const links = observedElements.value.slice(1);
  const firstTop = links[0]?.getBoundingClientRect().top;
  secondRowIndex.value =
    firstTop === undefined
      ? -1
      : links.findIndex(
          (link) => link.getBoundingClientRect().top > firstTop + 1,
        );
});
</script>

<style lang="scss">
.tags {
  display: flex;
  gap: calc(var(--global-space-fixed-4) / 2);
  flex-wrap: wrap;
}

.tags__link:first-child {
  anchor-name: --card-ticket-first-tag, --card-ticket-second-tag;
}

.tags__link--second-row {
  anchor-name: --card-ticket-second-tag;
}
</style>
