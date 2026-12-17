<template>
  <h2 class="prose-heading"><slot /></h2>
</template>

<style>
@scope (.post__content) to (:scope .post__content) {
  :scope > .prose-heading:first-child {
    margin-block-start: 0;
  }
}
</style>
