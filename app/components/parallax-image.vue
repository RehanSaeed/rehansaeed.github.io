<template>
  <span ref="container" class="parallax-image">
    <NuxtPicture
      format="avif"
      :legacy-format="legacyFormat"
      :src="src"
      :alt="alt"
      :width="width"
      :height="height"
      :sizes="sizes"
      densities="x1 x2"
      loading="lazy"
      :img-attrs="{ class: 'parallax-image__image' }" />
  </span>
</template>

<script setup lang="ts">
const props = defineProps<{
  /** Image source. */ src: string;
  /** Precomputed depth map corresponding to the image. */ depth: string;
  /** Alternative text for the image. */ alt: string;
  /** Intrinsic image width. */ width: number;
  /** Intrinsic image height. */ height: number;
  /** Responsive image sizes. */ sizes: string;
  /** Fallback image format. */ legacyFormat: "jpg" | "png";
}>();

const container = ref<HTMLElement>();

onMounted(() => {
  const root = container.value;
  const image = root?.querySelector("img");
  if (!root || !image) {
    return;
  }

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let disposed = false;
  let generation = 0;
  let effect: HTMLElement | undefined;

  const removeEffect = () => {
    generation++;
    effect?.remove();
    effect = undefined;
  };

  const canEnhance = () =>
    !disposed &&
    !effect &&
    visible &&
    !motion.matches &&
    window.isSecureContext &&
    Boolean(Reflect.get(navigator, "gpu")) &&
    Boolean(props.depth.trim()) &&
    image.complete &&
    image.naturalWidth > 0;

  const enhance = async () => {
    if (!canEnhance()) {
      return;
    }

    const attempt = ++generation;
    try {
      await import("img-auto-parallax/define");
      if (attempt !== generation || !canEnhance()) {
        return;
      }

      const element = document.createElement("img-auto-parallax");
      element.classList.add("parallax-image__effect");
      element.setAttribute("aria-hidden", "true");
      element.setAttribute("src-depth", props.depth);
      element.setAttribute("src", image.currentSrc || image.src);
      element.setAttribute("alt", "");
      element.setAttribute("trigger", "self-hover");
      effect = element;
      root.append(element);
    } catch (error) {
      console.warn("Parallax enhancement could not be loaded.", error);
    }
  };

  const onImageLoad = () => {
    if (effect) {
      effect.setAttribute("src", image.currentSrc || image.src);
    } else {
      void enhance();
    }
  };
  const onMotionChange = () => {
    if (motion.matches) {
      removeEffect();
    } else {
      void enhance();
    }
  };
  const onImageError = () => {
    removeEffect();
  };
  if (typeof Reflect.get(window, "IntersectionObserver") !== "function") {
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) {
        void enhance();
      }
    },
    { rootMargin: "200px" },
  );

  image.addEventListener("load", onImageLoad);
  image.addEventListener("error", onImageError);
  motion.addEventListener("change", onMotionChange);
  observer.observe(root);
  watch(
    () => props.depth,
    (depth) => {
      if (!depth.trim()) {
        removeEffect();
      } else if (effect) {
        effect.setAttribute("src-depth", depth);
      } else {
        void enhance();
      }
    },
  );
  onBeforeUnmount(() => {
    disposed = true;
    observer.disconnect();
    image.removeEventListener("load", onImageLoad);
    image.removeEventListener("error", onImageError);
    motion.removeEventListener("change", onMotionChange);
    removeEffect();
  });
});
</script>

<style lang="scss" scoped>
.parallax-image {
  position: relative;
  display: inline-block;
  max-inline-size: 100%;
}

.parallax-image :deep(.parallax-image__image) {
  display: block;
  max-inline-size: 100%;
  block-size: auto;
}

.parallax-image :deep(.parallax-image__effect) {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  opacity: 0;
  pointer-events: none;
}

.parallax-image :deep(.parallax-image__effect[data-state="ready"]) {
  opacity: 1;
  pointer-events: auto;
}
</style>
