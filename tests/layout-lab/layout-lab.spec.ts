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
    expect(options).toHaveLength(25);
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
    await expect(concept).toHaveValue(options[24]!);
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
        "timeline",
        "patchwork",
        "staircase",
        "frames",
        "runway",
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

  test("masonry flows independently down each column", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/layout-lab/?collection=blog&concept=masonry", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByLabel("Layout concept")).toBeEnabled();
    const columns = await page
      .locator(".layout-lab__item")
      .evaluateAll((items) => {
        const groups = new Map<number, { top: number; bottom: number }[]>();
        for (const item of items) {
          const bounds = item.getBoundingClientRect();
          const key = Math.round(bounds.left);
          const group = groups.get(key) ?? [];
          group.push({ top: bounds.top, bottom: bounds.bottom });
          groups.set(key, group);
        }
        return [...groups.values()].filter((group) => group.length > 1);
      });
    expect(columns.length).toBeGreaterThanOrEqual(2);
    for (const column of columns) {
      expect(column[1]!.top - column[0]!.bottom).toBeLessThan(80);
    }
    expect(Math.abs(columns[0]![1]!.top - columns[1]![1]!.top)).toBeGreaterThan(
      1,
    );
  });

  for (const width of [390, 1440]) {
    test(`cards adapt to their available width at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/layout-lab/?collection=blog&concept=rail", {
        waitUntil: "domcontentloaded",
      });
      const collection = page.getByLabel("Collection");
      await expect(collection).toBeEnabled();
      for (const value of ["blog", "portfolio"]) {
        await collection.selectOption(value);
        const card = page
          .locator(value === "blog" ? ".post-card" : ".portfolio-card")
          .first();
        await expect(card).toBeVisible();
        const bounds = await card.evaluate((article) => {
          const image = article.querySelector(
            ".post-card__header, .portfolio-card__header",
          )!;
          const content = article.querySelector(
            ".post-card__content, .portfolio-card__content",
          )!;
          const imageBounds = image.getBoundingClientRect();
          const contentBounds = content.getBoundingClientRect();
          return {
            padding: Number.parseFloat(
              getComputedStyle(article).paddingInlineStart,
            ),
            imageRight: imageBounds.right,
            imageBottom: imageBounds.bottom,
            contentLeft: contentBounds.left,
            contentTop: contentBounds.top,
          };
        });
        expect(bounds.padding).toBeLessThanOrEqual(20);
        if (width > 1000) {
          expect(bounds.imageRight).toBeLessThanOrEqual(bounds.contentLeft);
        } else {
          expect(bounds.imageBottom).toBeLessThanOrEqual(bounds.contentTop);
        }
      }
    });
  }

  test("multi-column cards use compact spacing", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/layout-lab/?collection=blog&concept=columns", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByLabel("Layout concept")).toBeEnabled();
    const cards = page.locator(".layout-lab__item");
    const positions = await cards.evaluateAll((items) =>
      items.slice(0, 2).map((item) => ({
        left: item.getBoundingClientRect().left,
        padding: Number.parseFloat(
          getComputedStyle(item.querySelector("article")!).paddingInlineStart,
        ),
      })),
    );
    expect(positions).toHaveLength(2);
    expect(positions[1]!.left).toBeGreaterThan(positions[0]!.left);
    expect(positions[0]!.padding).toBeLessThanOrEqual(20);
    expect(positions[1]!.padding).toBeLessThanOrEqual(20);
  });

  test("filmstrip remains keyboard browsable", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/layout-lab/?collection=blog&concept=filmstrip", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByLabel("Layout concept")).toBeEnabled();
    const filmstrip = page.locator(".layout-lab__grid--filmstrip");
    const size = await filmstrip.evaluate((element) => ({
      width: element.clientWidth,
      scrollWidth: element.scrollWidth,
    }));
    expect(size.scrollWidth).toBeGreaterThan(size.width);
    await filmstrip
      .locator(".layout-lab__item")
      .last()
      .getByRole("link")
      .first()
      .focus();
    await expect
      .poll(() => filmstrip.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0);
  });

  test("normal pages retain their original card layout and spacing", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [url, cardClass] of [
      ["/", "post-card"],
      ["/portfolio/", "portfolio-card"],
    ] as const) {
      await page.goto(url, { waitUntil: "domcontentloaded" });
      const card = page.locator(`.${cardClass}`).first();
      await expect(card).toBeVisible();
      const bounds = await card.evaluate((article, name) => {
        const image = article.querySelector(`.${name}__header`)!;
        const content = article.querySelector(`.${name}__content`)!;
        return {
          padding: Number.parseFloat(
            getComputedStyle(article).paddingInlineStart,
          ),
          imageBottom: image.getBoundingClientRect().bottom,
          contentTop: content.getBoundingClientRect().top,
        };
      }, cardClass);
      expect(bounds.padding).toBeGreaterThan(20);
      expect(bounds.imageBottom).toBeLessThanOrEqual(bounds.contentTop);
    }
  });
});
