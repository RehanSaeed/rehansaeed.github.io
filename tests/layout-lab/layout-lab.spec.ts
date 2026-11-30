import { expect, test } from "../e2e/fixtures";
import type { Page } from "@playwright/test";

const expectParagraphsWithinCards = async (page: Page) => {
  expect(
    await page.locator(".layout-lab__item p").evaluateAll((paragraphs) =>
      paragraphs.every((paragraph) => {
        const card = paragraph.closest(".layout-lab__item");
        if (!card) {
          return false;
        }
        const bounds = paragraph.getBoundingClientRect();
        const cardBounds = card.getBoundingClientRect();
        return (
          bounds.left >= cardBounds.left && bounds.right <= cardBounds.right
        );
      }),
    ),
  ).toBe(true);
};

test.describe("opt-in layout lab", () => {
  test("switches all concepts for both collections and shares the selected URL", async ({
    page,
  }) => {
    await page.goto("/layout-lab/?collection=portfolio&concept=cascade", {
      waitUntil: "domcontentloaded",
    });
    const collection = page.getByLabel("Collection");
    const concept = page.getByLabel("Layout concept");
    const options = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll<HTMLOptionElement>("#concept option"),
        (option) => option.value,
      ),
    );
    expect(options).toHaveLength(15);
    for (const value of ["blog", "portfolio"]) {
      await collection.selectOption(value);
      for (const option of options) {
        await concept.selectOption(option);
        await expect(page).toHaveURL(
          new RegExp(`collection=${value}&concept=${option}`),
        );
        await expect(page.locator(".layout-lab__item").first()).toBeVisible();
      }
    }
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(collection).toHaveValue("portfolio");
    await expect(concept).toHaveValue(options[14]!);
    await expect(
      page.getByRole("heading", { name: "Contributions at Microsoft" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Open Source" }),
    ).toBeVisible();
  });

  for (const width of [390, 1440]) {
    test(`representative layouts remain usable at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/layout-lab/?collection=blog&concept=feature", {
        waitUntil: "domcontentloaded",
      });
      for (const option of [
        "feature",
        "bento",
        "masonry",
        "container",
        "subgrid",
        "scroll",
      ]) {
        await page.getByLabel("Layout concept").selectOption(option);
        await expect(page.locator(".layout-lab__item")).toHaveCount(10);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        ).toBe(true);
        await expectParagraphsWithinCards(page);
      }
      await page.getByLabel("Collection").selectOption("portfolio");
      for (const option of ["feature", "masonry", "subgrid"]) {
        await page.getByLabel("Layout concept").selectOption(option);
        await expect(page.locator(".layout-lab__item").first()).toBeVisible();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        ).toBe(true);
        await expectParagraphsWithinCards(page);
      }
      await page.getByLabel("Collection").focus();
      await expect(page.getByLabel("Collection")).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.getByLabel("Layout concept")).toBeFocused();
      await expect(
        page.locator(".layout-lab__item").first().getByRole("link").first(),
      ).toBeVisible();
    });
  }
});
