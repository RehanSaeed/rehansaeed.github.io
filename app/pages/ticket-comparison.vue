<template>
  <div class="ticket-comparison">
    <u-heading id="ticket-comparison" level="1" center>
      Ticket cutout comparison
    </u-heading>
    <p class="ticket-comparison__description">
      The same portfolio card is shown twice. Compare the cutout aligned with
      the first tag row against the cutout halfway between the two tag rows.
      Browsers without both CSS border shapes and anchor positioning, and high
      contrast mode, show the standard fallback.
    </p>
    <div class="ticket-comparison__cards">
      <section
        class="ticket-comparison__example ticket-comparison__example--first">
        <u-heading id="ticket-first" level="2">First tag row</u-heading>
        <u-portfolio-card :portfolio="firstCard" />
      </section>
      <section
        class="ticket-comparison__example ticket-comparison__example--between">
        <u-heading id="ticket-between" level="2">Between tag rows</u-heading>
        <u-portfolio-card :portfolio="secondCard" />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
const { data: project } = await useAsyncData("ticket-comparison-project", () =>
  queryCollection("portfolio")
    .where("title", "=", "Microsoft 365 Companion Apps")
    .where("published", "=", true)
    .first(),
);
if (!project.value) {
  throw createError({ status: 404, statusText: "Page Not Found" });
}
const firstCard = { ...project.value, id: `${project.value.id}-first` };
const secondCard = { ...project.value, id: `${project.value.id}-between` };
useHead({
  title: "Ticket cutout comparison",
  meta: [{ name: "robots", content: "noindex, nofollow" }],
});
</script>

<style lang="scss">
.ticket-comparison {
  display: grid;
  gap: var(--global-space-fluid-5);
}

.ticket-comparison__description {
  justify-self: center;
  max-inline-size: var(--global-space-content-max-width);
}

.ticket-comparison__cards {
  display: grid;
  gap: var(--global-space-fluid-5);
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  justify-items: center;
}

.ticket-comparison__example {
  inline-size: min(100%, 22rem);
}

.ticket-comparison__example--first {
  --card-ticket-anchor-start: anchor(--card-ticket-first-tag center);
  --card-ticket-anchor-end: anchor(--card-ticket-first-tag center);
}

.ticket-comparison__example--between {
  --card-ticket-anchor-start: calc(
    (
        anchor(--card-ticket-first-tag center) +
          anchor(--card-ticket-tag center)
      ) /
      2
  );
  --card-ticket-anchor-end: calc(
    (
        anchor(--card-ticket-first-tag center) +
          anchor(--card-ticket-tag center)
      ) /
      2
  );
}
</style>
