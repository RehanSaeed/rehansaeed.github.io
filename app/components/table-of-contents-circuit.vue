<template>
  <svg
    class="table-of-contents-circuit"
    :height="height"
    aria-hidden="true"
    focusable="false">
    <path class="table-of-contents-circuit__track" :d="path" />
    <path
      ref="marker"
      class="table-of-contents-circuit__marker"
      :class="{ 'table-of-contents-circuit__marker--visible': markerVisible }"
      :d="path" />
  </svg>
</template>

<script setup lang="ts">
import { usePreferredReducedMotion } from "@vueuse/core";
import type { ICircuitRow } from "~/utils/table-of-contents-geometry";

const props = defineProps<{
  /** Height of the rendered circuit in CSS pixels. */
  height: number;
  /** SVG path shared by the track and its animated marker. */
  path: string;
}>();

const marker = useTemplateRef<SVGPathElement>("marker");
const reducedMotion = usePreferredReducedMotion();
const markerVisible = ref(false);
let animation: Animation | undefined;
let selectedRowId: string | undefined;

const animateToRow = (
  row: Pick<ICircuitRow, "id" | "top" | "bottom"> | undefined,
  force = false,
) => {
  if (!row) {
    animation?.cancel();
    animation = undefined;
    selectedRowId = undefined;
    markerVisible.value = false;
    return;
  }
  if (!force && selectedRowId === row.id) {
    return;
  }
  const path = marker.value;
  if (!path || !props.path) {
    return;
  }
  const length = path.getTotalLength();
  const lengthAt = (y: number) => {
    let low = 0;
    let high = length;
    for (let index = 0; index < 20; index++) {
      const middle = (low + high) / 2;
      if (path.getPointAtLength(middle).y < y) {
        low = middle;
      } else {
        high = middle;
      }
    }
    return (low + high) / 2;
  };
  const start = lengthAt(row.top);
  const end = lengthAt(row.bottom);
  const targetOffset = `${-start}px`;
  const targetDash = `${end - start}px ${length}px`;
  const style = getComputedStyle(path);
  const previousOffset = markerVisible.value
    ? style.strokeDashoffset
    : targetOffset;
  const previousDash = markerVisible.value ? style.strokeDasharray : targetDash;
  animation?.cancel();
  animation = path.animate(
    [
      { strokeDashoffset: previousOffset, strokeDasharray: previousDash },
      { strokeDashoffset: targetOffset, strokeDasharray: targetDash },
    ],
    {
      duration:
        reducedMotion.value === "reduce" || force
          ? 0
          : Number.parseFloat(style.getPropertyValue("--global-duration-3")),
      easing: style.getPropertyValue("--ease-out-cubic").trim(),
      fill: "forwards",
    },
  );
  selectedRowId = row.id;
  markerVisible.value = true;
};

defineExpose({ animateToRow });

onBeforeUnmount(() => {
  animation?.cancel();
});
</script>

<style lang="scss">
@scope (.table-of-contents-circuit) to (:scope .table-of-contents-circuit) {
  :scope {
    --table-of-contents-circuit-highlight: var(--global-link-color);
    --table-of-contents-circuit-track: var(--global-placeholder-color);

    inline-size: var(--global-space-fixed-5);
    inset-block-start: 0;
    inset-inline-start: 0;
    overflow: visible;
    pointer-events: none;
    position: absolute;

    &:dir(rtl) {
      transform: scaleX(-1);
    }
  }

  .table-of-contents-circuit__track,
  .table-of-contents-circuit__marker {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: var(--global-border-width-3);
  }

  .table-of-contents-circuit__track {
    stroke: var(--table-of-contents-circuit-track);
  }

  .table-of-contents-circuit__marker {
    opacity: 0;
    stroke: var(--table-of-contents-circuit-highlight);
  }

  .table-of-contents-circuit__marker--visible {
    opacity: 1;
  }

  @media (forced-colors: active) {
    :scope {
      --table-of-contents-circuit-highlight: Highlight;
      --table-of-contents-circuit-track: CanvasText;
    }

    .table-of-contents-circuit__track,
    .table-of-contents-circuit__marker {
      forced-color-adjust: none;
    }
  }
}
</style>
