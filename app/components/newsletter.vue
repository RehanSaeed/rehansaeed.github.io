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
      <p id="newsletter-description" class="newsletter__description">
        Stay up to date! Get all the latest &amp; greatest posts delivered
        straight to your inbox!
      </p>
      <u-label for="email" class="newsletter__label"> Email address </u-label>
      <u-textbox
        id="email"
        class="newsletter__field"
        control-class="newsletter__control"
        aria-describedby="newsletter-error"
        name="EMAIL"
        placeholder="you@example.com"
        required
        type="email"
        autocapitalize="off"
        autocorrect="off" />
      <u-field-error id="newsletter-error" class="newsletter__error">
        Enter an email address in the format you@example.com.
      </u-field-error>
      <u-button variant="secondary" submit class="newsletter__button"
        >Subscribe</u-button
      >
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
@use "~/assets/style/abstracts/visually-hidden";

.newsletter {
  content-visibility: auto;
  contain-intrinsic-size: 354px;
}

.newsletter__form {
  display: grid;
  gap: var(--global-space-fluid-3);
  grid-template-areas:
    "title title title title"
    "description description description description"
    ". input button ."
    "error error error error";
  grid-template-columns: 1fr auto auto 1fr;

  @include breakpoints.respond-below(md) {
    grid-template-areas:
      "title title title"
      "description description description"
      ". input ."
      ". button ."
      "error error error";
    grid-template-columns: 1fr auto 1fr;
  }
}

.newsletter__form:has(.newsletter__control:user-invalid) .newsletter__error {
  display: block;
}

.newsletter__description {
  grid-area: description;
  justify-self: center;
  margin: 0;
  text-align: center;
}

.newsletter__field {
  display: contents;
}

.newsletter__control {
  grid-area: input;
}

.newsletter__title {
  grid-area: title;
  margin-block-start: 0;
  text-align: center;
}

.newsletter__error {
  display: none;
  grid-area: error;
}

.newsletter__label {
  @include visually-hidden.visually-hidden();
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
