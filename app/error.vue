<template>
  <NuxtLayout>
    <div class="not-found">
      <u-heading id="not-found" level="1" center>404 Not Found</u-heading>

      <u-arrows class="not-found__arrows" />

      <u-card class="not-found__content">
        <p>Didn't find what you were looking for?</p>
        <u-link-button variant="secondary" to="/">Go Home</u-link-button>
      </u-card>
    </div>
  </NuxtLayout>
</template>

<script setup lang="ts">
defineProps({
  /** Nuxt error used to render the error page. */ error: {
    type: Object,
    required: true,
  },
});

useHead({
  title: "Not Found",
});
useRobotsRule("noindex, follow");
</script>

<style lang="scss">
@scope (.not-found) to (:scope .not-found) {
  :scope {
    display: grid;
    gap: var(--global-space-fluid-5);
  }

  .not-found__arrows {
    margin-inline: calc(var(--global-space-main) * -1);
  }

  .not-found__content {
    justify-self: center;

    display: grid;
    justify-items: center;
    text-align: center;
  }
}
</style>
