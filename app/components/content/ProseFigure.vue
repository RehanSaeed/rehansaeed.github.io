<template>
  <figure class="prose-figure"><slot /></figure>
</template>

<style>
@scope (.prose-figure) to (:scope .prose-figure) {
  :scope {
    --prose-embed-margin-block-start: 0;
    --prose-embed-margin-block-end: 0;
    margin-block: var(--global-space-fixed-5);
    margin-inline: 0;
  }
}
</style>
