<template>
  <u-card class="newsletter">
    <form
      class="newsletter__form"
      method="post"
      :action="metadata.mailchimpUrl">
      <u-heading
        id="newsletter"
        class="newsletter__title"
        level="2"
        center
        href="#newsletter"
        >Newsletter</u-heading
      >
      <u-input-field
        id="email"
        class="newsletter__field"
        label-class="newsletter__label"
        name="EMAIL"
        placeholder="you@example.com"
        required
        type="email"
        autocapitalize="off"
        autocorrect="off">
        <template #label>
          Stay up to date! Get all the latest &amp; greatest posts delivered
          straight to your inbox!
        </template>
        <template #actions>
          <u-button variant="secondary" submit class="newsletter__button"
            >Subscribe</u-button
          >
        </template>
        <template #error>
          Enter an email address in the format you@example.com.
        </template>
      </u-input-field>
      <!-- real people should not fill this in and expect good things - do not remove this or risk form bot signups-->
      <input
        aria-hidden="true"
        type="text"
        name="b_0d1d7c30db26dd0a4aa1b5b40_07ce865066"
        style="position: absolute; inset-inline-start: -5000px"
        tabindex="-1"
        value />
    </form>
  </u-card>
</template>

<script setup lang="ts">
defineOptions({ name: "u-newsletter" });
const metadata = useAppConfig().site;
</script>

<style lang="scss">
@use "~/assets/style/abstracts/breakpoints";

.newsletter {
  content-visibility: auto;
  contain-intrinsic-size: 354px;
}

.newsletter__form {
  display: grid;
  gap: var(--global-space-fluid-3);
}

.newsletter__field {
  --textbox-grid-area: input;
  --field-error-grid-area: error;

  display: grid;
  gap: var(--global-space-fluid-3);
  grid-template-areas:
    "label label label label"
    ". input button ."
    "error error error error";
  grid-template-columns: 1fr auto auto 1fr;

  @include breakpoints.respond-below(md) {
    grid-template-areas:
      "label label label"
      ". input ."
      ". button ."
      "error error error";
    grid-template-columns: 1fr auto 1fr;
  }
}

.newsletter__title {
  margin-block-start: 0;
  text-align: center;
}

.newsletter__label {
  grid-area: label;
  justify-self: center;
  margin-block-end: var(--global-space-fixed-4);
  text-align: center;
}

.newsletter__button {
  grid-area: button;
}

@media print {
  .newsletter {
    display: none;
  }
}
</style>
