import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const postPath =
  "/optimally-configuring-open-telemetry-tracing-for-asp-net-core/";
const mentionsApi = /^https:\/\/webmention\.io\/api\/mentions\?/;
const deferredSections = [
  [".webmentions", '.webmentions[aria-busy="false"]'],
  [".comments", ".comments__status"],
  [".newsletter", ".newsletter__form"],
] as const;

const observeSkipping = async (card: Locator) => {
  await card.evaluate((element) => {
    element.addEventListener("contentvisibilityautostatechange", (event) => {
      if ("skipped" in event) {
        element.setAttribute("data-test-skipped", String(event.skipped));
      }
    });
  });
};

const height = (card: Locator) =>
  card.evaluate((element) => element.getBoundingClientRect().height);

const expectRememberedHeight = async (page: Page, card: Locator) => {
  await expect(card).toHaveAttribute("data-test-skipped", "false");
  const renderedHeight = await height(card);
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await expect(card).toHaveAttribute("data-test-skipped", "true");
  await expect
    .poll(async () => Math.abs((await height(card)) - renderedHeight))
    .toBeLessThanOrEqual(1);
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveAttribute("data-test-skipped", "false");
  await expect
    .poll(async () => Math.abs((await height(card)) - renderedHeight))
    .toBeLessThanOrEqual(1);
  return renderedHeight;
};

test.beforeEach(async ({ page }) => {
  await page.route(
    "**/api.github.com/repos/RehanSaeed/rehansaeed.github.io/issues/607/comments*",
    (route) =>
      route.fulfill({ status: 403, json: { message: "Use saved comments" } }),
  );
  await page.route(mentionsApi, (route) =>
    route.fulfill({ json: { links: [] } }),
  );
});

for (const [index, [selector, readySelector]] of deferredSections.entries()) {
  test(`${selector} remembers rendered height across scrolling and resizing`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(postPath);
    await expect(
      page.getByRole("button", { name: "Open search", exact: true }),
    ).toBeEnabled();
    await page.evaluate(() => document.fonts.ready);
    // Measure preceding sections before testing remembered sizes, not first-render shifts.
    for (const [
      precedingSelector,
      precedingReadySelector,
    ] of deferredSections.slice(0, index)) {
      const precedingCard = page.locator(precedingSelector);
      await precedingCard.scrollIntoViewIfNeeded();
      await expect(page.locator(precedingReadySelector)).toBeVisible();
    }
    const card = page.locator(selector);
    await observeSkipping(card);
    await card.scrollIntoViewIfNeeded();
    await expect(page.locator(readySelector)).toBeVisible();
    await expect(card).toHaveCSS(
      "contain-intrinsic-inline-size",
      /^(?:auto )?none$/,
    );
    // Let the first onscreen rendering finish before testing an offscreen transition.
    await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    });

    await page.evaluate(() => {
      window.scrollTo(0, 0);
    });
    await expect(card).toHaveAttribute("data-test-skipped", "true");
    await card.scrollIntoViewIfNeeded();
    await expect(card).toHaveAttribute("data-test-skipped", "false");
    await expectRememberedHeight(page, card);
    await expectRememberedHeight(page, card);
    await page.evaluate(() => {
      window.scrollTo(0, 0);
    });
    await expect(card).toHaveAttribute("data-test-skipped", "true");
    await page.setViewportSize({ width: 375, height: 900 });
    await card.scrollIntoViewIfNeeded();
    await expectRememberedHeight(page, card);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(375);
  });
}

test("Web Mentions remembers its new height after a delayed response", async ({
  page,
}) => {
  let release!: () => void;
  const responseReady = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(mentionsApi, async (route) => {
    await responseReady;
    await route.fulfill({
      json: {
        links: Array.from({ length: 8 }, (_, index) => ({
          id: `reply-${index}`,
          activity: { type: "reply" },
          data: {
            url: `https://example.com/reply/${index}`,
            published: "2026-01-02T00:00:00Z",
            content: "<p>A late-loaded reply changes the card height.</p>",
          },
        })),
      },
    });
  });
  await page.goto(postPath);
  await expect(
    page.getByRole("button", { name: "Open search", exact: true }),
  ).toBeEnabled();
  await page.evaluate(() => document.fonts.ready);
  const card = page.locator(".webmentions");
  await observeSkipping(card);
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveAttribute("aria-busy", "true");
  const skeletonHeight = await expectRememberedHeight(page, card);
  release();
  await expect(card).toHaveAttribute("aria-busy", "false");
  await expect(card.locator(".webmentions__reply-count")).toHaveText(
    "8 Replies",
  );
  await expect.poll(() => height(card)).not.toBe(skeletonHeight);
  await expectRememberedHeight(page, card);
  await expectRememberedHeight(page, card);
});
