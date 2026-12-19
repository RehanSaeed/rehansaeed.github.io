<template>
  <div>
    <p v-if="meta.dateModified" class="post-meta">
      Posted
      <u-time class="dt-published" :datetime="meta.date" /> and updated
      <u-time class="dt-updated" :datetime="meta.dateModified" /> -
      <strong>{{ meta.timeToRead }} min read</strong>
    </p>
    <p v-else class="post-meta">
      Posted
      <u-time class="dt-published" :datetime="meta.date" /> -
      <strong>{{ meta.timeToRead }} min read</strong>
    </p>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: "u-post-meta" });
defineProps({
  /** Metadata associated with the content. */ meta: {
    type: Object,
    required: true,
  },
});
</script>

<style lang="scss">
@scope (.post-meta) to (:scope .post-meta) {
  :scope {
    font-size: var(--global-font-size-1);
    margin-block-end: 0;
    opacity: 0.8;
  }
}
</style>
