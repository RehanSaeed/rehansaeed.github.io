<template>
  <div class="parallax-preview">
    <h1>Image parallax preview</h1>
    <p>
      Move your pointer over each image to explore the effect. Reduced motion
      keeps the original images still; the photograph also requires WebGPU.
    </p>
    <h2>AI-generated blog hero</h2>
    <figure class="parallax-preview__figure parallax-preview__hero">
      <u-layered-hero
        src="/images/hero/AI-Agents-Upgrading-a-Blog-With-Human-Code-Review-1600x900.png"
        alt="A person reviews web pages at a desk while a black cat plays beside a basket"
        :width="1600"
        :height="900"
        sizes="320:100vw 480:100vw sm:100vw md:640px"
        :layers="heroLayers" />
      <figcaption>
        The scene, centre panel and cat move on separate planes. The person and
        desk remain part of the same plane in this experimental example.
      </figcaption>
    </figure>
    <h2>Photograph</h2>
    <figure class="parallax-preview__figure parallax-preview__photo">
      <u-parallax-image
        src="/images/parallax/arch-window.jpg"
        depth="/images/parallax/arch-window-depth.svg"
        alt="A seagull overlooking the sea, seen through an arched window"
        :width="1600"
        :height="2400"
        sizes="320:100vw 480:100vw sm:100vw md:640px"
        legacy-format="jpg" />
      <figcaption>
        Photo by
        <a href="https://unsplash.com/photos/dkCfeiBdCO4">Dmitry Kropachev</a>
        on <a href="https://unsplash.com/license">Unsplash</a>. The depth map is
        hand-drawn for this image.
      </figcaption>
    </figure>
  </div>
</template>

<script setup lang="ts">
const heroLayers = [
  {
    src: "/images/parallax/ai-hero-scene-1696x954.png",
    avif: "/images/parallax/ai-hero-scene-1696x954.avif",
    travel: -0.5,
  },
  {
    src: "/images/parallax/ai-hero-panel-1696x954.png",
    avif: "/images/parallax/ai-hero-panel-1696x954.avif",
    travel: 1.4,
  },
  {
    src: "/images/parallax/ai-hero-foreground-1696x954.png",
    avif: "/images/parallax/ai-hero-foreground-1696x954.avif",
    travel: 2.3,
  },
];

useHead({
  title: "Image parallax preview",
  meta: [{ name: "robots", content: "noindex, nofollow" }],
});
</script>

<style lang="scss" scoped>
.parallax-preview {
  --parallax-preview-width: 40rem;

  max-inline-size: var(--parallax-preview-width);
  margin-inline: auto;
}

.parallax-preview__figure {
  margin-inline: 0;
}
</style>
