import type { Locator } from "@playwright/test";

export const waitForListingPaint = (link: Locator) =>
  link.evaluate(async (element) => {
    const card = element.closest(".post-card");
    const images = [
      ...document.querySelectorAll<HTMLImageElement>(".posts img"),
    ];
    await Promise.all([
      document.fonts.ready,
      ...images
        .filter((image) => {
          const bounds = image.getBoundingClientRect();
          return bounds.bottom > 0 && bounds.top < innerHeight;
        })
        .map((image) => image.decode()),
      ...(card?.getAnimations() ?? []).map((animation) => animation.finished),
    ]);
    // Enter need not wait for a paint after focus and scrolling, unlike a pointer click.
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
