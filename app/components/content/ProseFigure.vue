<template>
  <figure class="prose-figure"><slot /></figure>
</template>

<style>
.prose-figure {
  --prose-embed-margin-block-start: 0;
  --prose-embed-margin-block-end: 0;
  margin-block: var(--global-space-fixed-5);
  margin-inline: 0;
}

.prose-figure:has(> figcaption:last-child) {
  margin-block-end: calc(
    var(--global-space-fixed-5) + var(--global-space-fixed-3)
  );
}
</style>
