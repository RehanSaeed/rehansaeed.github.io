import type { E2EFixtures } from "./fixtures";
import { expect, test } from "./fixtures";

for (const width of [375, 1280, 1920]) {
  async function verifyCardSizing({ page }: Pick<E2EFixtures, "page">) {
    await page.setViewportSize({ width, height: 1080 });
    const measurements = [];
    for (const path of ["/", "/2/", "/tag/net/", "/portfolio/"]) {
      await page.goto(path);
      const card = page.locator(".post-card, .portfolio-card").first();
      await expect(card).toHaveClass(/card--compact/);
      await card.scrollIntoViewIfNeeded();
      await page.evaluate(() => document.fonts.ready);
      const image = card.locator(".post-card__image, .portfolio-card__image");
      if (await image.count()) {
        await image.evaluate((element: HTMLImageElement) => element.decode());
      }
      const compact = await card.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
          width: bounds.width,
          height: bounds.height,
          fontSize: Number.parseFloat(style.fontSize),
          padding: Number.parseFloat(style.paddingTop),
          columns: getComputedStyle(
            element.parentElement!,
          ).gridTemplateColumns.split(" ").length,
        };
      });
      measurements.push(compact);
      expect(compact.fontSize).toBeGreaterThanOrEqual(16);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      if (width === 1920) {
        const original = await card.evaluate((element) => {
          const grid = element.parentElement!;
          const cards = [...grid.querySelectorAll(".card--compact")];
          cards.forEach((card) => {
            card.classList.remove("card--compact");
          });
          const bounds = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          const result = {
            width: bounds.width,
            height: bounds.height,
            fontSize: Number.parseFloat(style.fontSize),
            padding: Number.parseFloat(style.paddingTop),
            columns:
              getComputedStyle(grid).gridTemplateColumns.split(" ").length,
          };
          cards.forEach((card) => {
            card.classList.add("card--compact");
          });
          return result;
        });
        expect(compact.columns).toBe(original.columns);
        expect(
          Math.abs(compact.width - original.width * 0.85),
        ).toBeLessThanOrEqual(1);
        expect(compact.height).toBeLessThan(original.height);
        expect(compact.fontSize).toBeCloseTo(original.fontSize * 0.85, 1);
        expect(compact.padding).toBeCloseTo(original.padding * 0.85, 1);
      }
    }
    const reference = measurements[0]!;
    for (const size of measurements.slice(1)) {
      expect(size.width).toBeCloseTo(reference.width, 1);
      expect(size.padding).toBeCloseTo(reference.padding, 1);
      expect(size.fontSize).toBeCloseTo(reference.fontSize, 1);
    }
  }

  test(`Blog and Portfolio cards share modest compact sizing at ${width}px`, async ({
    page,
  }) => {
    await expect(
      verifyCardSizing({
        page,
      }),
    ).resolves.toBeUndefined();
  });
}

// Measures the visible space around and between each post card's items, from
// the first line's cap height to the last line's baseline.
async function measurePostCards(page: E2EFixtures["page"], path: string) {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const cards = page.locator(".post-card");
  await expect(cards).not.toHaveCount(0);
  return cards.evaluateAll((elements) => {
    const context = document.createElement("canvas").getContext("2d")!;
    const text = (element: Element) => {
      const style = getComputedStyle(element);
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const metrics = context.measureText("H");
      const range = document.createRange();
      range.selectNodeContents(element);
      const tops = [...range.getClientRects()]
        .filter((rect) => rect.width > 0)
        .map((rect) => rect.top);
      return {
        top:
          Math.min(...tops) +
          metrics.fontBoundingBoxAscent -
          metrics.actualBoundingBoxAscent,
        bottom: Math.max(...tops) + metrics.fontBoundingBoxAscent,
      };
    };
    return elements.map((element) => {
      const card = element.getBoundingClientRect();
      // Posts without a hero image hide the header.
      const header = element.querySelector(".post-card__header")!;
      const imageBottom = header.getClientRects().length
        ? header.getBoundingClientRect().bottom
        : card.top;
      const tags = [...element.querySelectorAll(".tags__link")].map((tag) =>
        tag.getBoundingClientRect(),
      );
      const items = [
        text(element.querySelector(".post-card__title")!),
        text(element.querySelector(".post-card__description")!),
        text(element.querySelector(".post-meta")!),
        ...(tags.length
          ? [
              {
                top: Math.min(...tags.map((tag) => tag.top)),
                bottom: Math.max(...tags.map((tag) => tag.bottom)),
              },
            ]
          : []),
      ];
      return {
        name: `${element.getAttribute("data-post-permalink")} on ${location.pathname}`,
        columns: getComputedStyle(
          element.parentElement!,
        ).gridTemplateColumns.split(" ").length,
        padding: Number.parseFloat(getComputedStyle(element).paddingLeft),
        gap: Number.parseFloat(
          getComputedStyle(element.querySelector(".post-card__content")!)
            .rowGap,
        ),
        top: items[0]!.top - imageBottom,
        bottom: card.bottom - items.at(-1)!.bottom,
        // Title to description, description to metadata, metadata to tags.
        gaps: items
          .slice(1)
          .map((item, index) => item.top - items[index]!.bottom),
      };
    });
  });
}

const expectNear = (actual: number, expected: number, message: string) => {
  expect(Math.abs(actual - expected), message).toBeLessThanOrEqual(2);
};

for (const width of [320, 577, 868, 1440, 1920]) {
  test(`Post cards keep even visible insets and gaps at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    for (const path of ["/", "/tag/microsoft/"]) {
      for (const card of await measurePostCards(page, path)) {
        expect(card.columns, card.name).toBe(1);
        expectNear(card.top, card.padding, card.name);
        expectNear(card.bottom, card.padding, card.name);
        for (const gap of card.gaps) {
          expectNear(gap, card.gap, card.name);
        }
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
  });
}

test("Shorter post cards sharing a row keep their tags at the bottom inset", async ({
  page,
}) => {
  await page.setViewportSize({ width: 2560, height: 1000 });
  const cards = await measurePostCards(page, "/");
  expect(cards[0]!.columns).toBeGreaterThan(1);
  for (const card of cards) {
    const [titleToDescription, descriptionToMeta, ...rest] = card.gaps;
    expectNear(card.top, card.padding, card.name);
    expectNear(card.bottom, card.padding, card.name);
    expectNear(titleToDescription!, card.gap, card.name);
    // Shorter cards put their extra height above the metadata.
    expect(descriptionToMeta, card.name).toBeGreaterThan(card.gap - 2);
    for (const gap of rest) {
      expectNear(gap, card.gap, card.name);
    }
  }
});
