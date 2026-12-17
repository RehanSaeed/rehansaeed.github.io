<template>
  <span
    ref="container"
    class="layered-hero"
    :class="{ 'layered-hero--active': layersReady }"
    @pointermove="moveLayers"
    @pointerleave="resetLayers">
    <NuxtPicture
      :src="src"
      :alt="alt"
      :width="width"
      :height="height"
      :sizes="sizes"
      format="avif"
      legacy-format="png"
      :img-attrs="{ class: 'layered-hero__image' }" />
    <span
      v-if="shouldLoadLayers"
      :key="layerSources"
      class="layered-hero__planes">
      <picture
        v-for="layer in layers"
        :key="layer.src"
        class="layered-hero__plane">
        <source :srcset="layer.avif" type="image/avif" />
        <img
          class="layered-hero__image"
          :src="layer.src"
          alt=""
          :width="width"
          :height="height"
          @load="onLayerLoad(layer.src)"
          @error="onLayerError(layer.src)" />
      </picture>
    </span>
  </span>
</template>

<script setup lang="ts">
import {
  useIntersectionObserver,
  useMediaQuery,
  usePreferredReducedMotion,
} from "@vueuse/core";

interface HeroLayer {
  /** PNG image URL, including transparency for foreground planes. */
  src: string;
  /** AVIF companion URL. */
  avif: string;
  /** Horizontal travel, as a percentage of the plane width (at most 2.8). */
  travel: number;
}

const props = defineProps<{
  /** Canonical static hero image. */
  src: string;
  /** Alternative text describing the complete illustration. */
  alt: string;
  /** Intrinsic image width. */
  width: number;
  /** Intrinsic image height. */
  height: number;
  /** Responsive image sizes. */
  sizes: string;
  /** Back-to-front planes with three percent overscan on each edge. */
  layers: HeroLayer[];
}>();

const container = ref<HTMLElement>();
const visible = ref(false);
const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");
const reducedMotion = usePreferredReducedMotion();
const supported = ref(false);
const failed = ref(false);
const loaded = ref<string[]>([]);
const layerSources = computed(() =>
  JSON.stringify(props.layers.map(({ src, avif }) => [src, avif])),
);
const shouldLoadLayers = computed(
  () =>
    supported.value &&
    visible.value &&
    finePointer.value &&
    reducedMotion.value === "no-preference" &&
    !failed.value &&
    props.layers.length > 0,
);
const layersReady = computed(
  () =>
    shouldLoadLayers.value &&
    props.layers.every((layer) => loaded.value.includes(layer.src)),
);
let animations: Animation[] = [];

onMounted(() => {
  supported.value = typeof Element.prototype.animate === "function";
});

useIntersectionObserver(
  container,
  ([entry]) => {
    visible.value = entry?.isIntersecting ?? false;
  },
  { rootMargin: "200px" },
);

const onLayerLoad = (src: string) => {
  if (!loaded.value.includes(src)) {
    loaded.value = [...loaded.value, src];
  }
};
const onLayerError = (src: string) => {
  failed.value = true;
  console.warn(`The parallax hero layer could not be loaded: ${src}`);
};
const resetLayers = () => {
  for (const animation of animations) {
    animation.cancel();
  }
  animations = [];
};
const moveLayers = (event: PointerEvent) => {
  if (!layersReady.value || event.pointerType === "touch") {
    return;
  }
  const bounds = container.value?.getBoundingClientRect();
  if (!bounds?.width || !container.value) {
    return;
  }
  if (animations.length === 0) {
    const planes = container.value.querySelectorAll<HTMLElement>(
      ".layered-hero__plane",
    );
    if (
      planes.length !== props.layers.length ||
      [...planes].some((plane) => typeof plane.animate !== "function")
    ) {
      return;
    }
    animations = [...planes].map((plane, index) => {
      const travel = props.layers[index]!.travel;
      const animation = plane.animate(
        [
          { transform: `translateX(${-travel}%)` },
          { transform: `translateX(${travel}%)` },
        ],
        { duration: 1000, fill: "both" },
      );
      animation.pause();
      return animation;
    });
  }
  const position =
    Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width)) *
    1000;
  for (const animation of animations) {
    animation.currentTime = position;
  }
};

watch(shouldLoadLayers, (enabled) => {
  if (!enabled) {
    resetLayers();
    loaded.value = [];
  }
});
watch(() => props.layers, resetLayers);
watch(layerSources, () => {
  loaded.value = [];
  failed.value = false;
});
onBeforeUnmount(resetLayers);
</script>

<style lang="scss" scoped>
.layered-hero {
  --layered-hero-scale: 1.06;

  position: relative;
  display: block;
  overflow: hidden;
}

.layered-hero__planes,
.layered-hero__plane {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.layered-hero__planes {
  opacity: 0;
  scale: var(--layered-hero-scale);
}

.layered-hero--active .layered-hero__planes {
  opacity: 1;
}

.layered-hero :deep(.layered-hero__image) {
  display: block;
  max-inline-size: 100%;
  block-size: auto;
}
</style>
