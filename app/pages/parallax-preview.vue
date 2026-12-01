<template>
  <div class="parallax-preview">
    <h1>Image parallax preview</h1>
    <p>
      Move your pointer over the image to explore the effect. The original image
      remains available when motion is reduced or WebGPU is unavailable.
    </p>
    <figure class="parallax-preview__figure">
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
