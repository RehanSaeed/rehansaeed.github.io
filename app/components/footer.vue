<template>
  <footer class="footer">
    <u-arrows class="footer__arrows" />

    <u-newsletter class="footer__newsletter" />

    <u-author
      class="footer_author"
      heading-id="footer-author"
      heading-level="2" />

    <section class="footer__text">
      <span class="footer__copyright"
        >Copyright © {{ year }} {{ metadata.author.name }}</span
      >
      <span>|</span>
      <span class="footer__copyright"><a href="/sitemap.xml">Sitemap</a></span>
      <span>|</span>
      <span class="footer__links"
        >Built with <a href="https://nuxt.com">Nuxt</a></span
      >
      <span>|</span>
      <span class="footer__links"
        >Code on <a :href="metadata.repository.url">GitHub</a></span
      >
    </section>
  </footer>
</template>

<script setup lang="ts">
defineOptions({ name: "u-footer" });
const metadata = useAppConfig().site;
// Hydrate with the generated year before showing the browser's current year.
const year = useState("footer-year", () => new Date().getFullYear());
onMounted(() => {
  year.value = new Date().getFullYear();
});
</script>

<style lang="scss">
.footer {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--global-space-fluid-5);
}

.footer__newsletter {
  justify-self: center;
  max-inline-size: 100%;
}

.footer__text {
  display: flex;
  align-items: center;
  justify-content: center;
  padding-block-end: var(--global-space-fluid-5);
  text-align: center;
  font-size: var(--global-font-size-1);

  > span {
    margin: 0 0.35em;
  }
}

// `em` in media queries follows the text size, so this only applies to large text on narrow screens.
@media (width < 20em) {
  .footer__text {
    flex-wrap: wrap;
  }
}

@media print {
  .footer {
    display: none;
  }
}
</style>
