import sharp from "sharp";
import type { Locator, Page } from "@playwright/test";
import type { NuxtApp } from "nuxt/app";
import { expect, test } from "./fixtures";

type NuxtRoot = HTMLElement & {
  __vue_app__?: { config: { globalProperties: { $nuxt: NuxtApp } } };
};

const waitForHydration = (page: Page) =>
  page.waitForFunction(() => {
    const app =
      document.querySelector<NuxtRoot>("#__nuxt")?.__vue_app__?.config
        .globalProperties.$nuxt;
    return app && !app.isHydrating;
  });

const ticketGeometry = (card: Locator) =>
  card.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const tags = [...element.querySelectorAll(".tags__link")].map((tag) =>
      tag.getBoundingClientRect(),
    );
    const first = tags[0];
    const second = tags.find((tag) => tag.top > (first?.top ?? 0) + 1);
    const firstCenter = first ? first.top + first.height / 2 - bounds.top : 0;
    const secondCenter = second
      ? second.top + second.height / 2 - bounds.top
      : firstCenter;
    const upperEnd =
      bounds.height -
      Number.parseFloat(getComputedStyle(element, "::before").bottom);
    const lowerStart = Number.parseFloat(
      getComputedStyle(element, "::after").top,
    );
    return {
      firstCenter,
      secondCenter,
      notchCenter: (upperEnd + lowerStart) / 2,
      rows: new Set(tags.map((tag) => tag.top)).size,
      supported:
        CSS.supports(
          "border-shape",
          "shape(from 0 0, line to 100% 100%, close)",
        ) &&
        CSS.supports("anchor-scope", "--card-ticket-first-tag") &&
        CSS.supports(
          "inset-block-start",
          "anchor(--card-ticket-first-tag center)",
        ),
    };
  });

const expectTicketPlacement = async (card: Locator) => {
  await expect
    .poll(async () => {
      const { firstCenter, secondCenter, notchCenter, supported } =
        await ticketGeometry(card);
      return supported
        ? Math.abs(notchCenter - (firstCenter + secondCenter) / 2)
        : 0;
    })
    .toBeLessThan(1);
};

const notchAlignment = (
  supported: boolean,
  centre: number,
  start: number,
  end: number,
  pixel: (x: number, y: number) => Buffer,
) => {
  if (!supported) {
    return true;
  }
  const isNotch = (y: number) => !pixel(1, y).equals(pixel(20, y));
  if (!isNotch(centre)) {
    return false;
  }
  let first = centre;
  let last = centre;
  while (first > start && isNotch(first - 1)) {
    first--;
  }
  while (last < end && isNotch(last + 1)) {
    last++;
  }
  return Math.abs((first + last) / 2 - centre) <= 2;
};

for (const { theme, width, path, selector } of [
  { theme: "light", width: 1440, path: "/", selector: "post-card" },
  { theme: "dark", width: 390, path: "/", selector: "post-card" },
  {
    theme: "light",
    width: 1440,
    path: "/portfolio/",
    selector: "portfolio-card",
  },
  {
    theme: "dark",
    width: 390,
    path: "/portfolio/",
    selector: "portfolio-card",
  },
] as const) {
  test(`${selector} ticket cards preserve navigation and focus in ${theme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

    const cards = page.locator(`.${selector}`);
    const card = cards.first();
    await expect(cards.first()).toHaveClass(/card--ticket/);
    const ticketCards = await cards.evaluateAll((elements) =>
      elements.every((element) => element.classList.contains("card--ticket")),
    );
    expect(ticketCards).toBe(true);
    const overlappingImages = await cards.evaluateAll((elements, selector) => {
      const supported = CSS.supports(
        "border-shape",
        "shape(from 0 0, line to 100% 100%, close)",
      );
      return elements.flatMap((element) => {
        const probe = document.createElement("span");
        probe.style.cssText =
          "position:absolute;visibility:hidden;width:var(--card-ticket-notch)";
        element.append(probe);
        const notch = probe.getBoundingClientRect().width;
        probe.remove();
        const bounds = element.getBoundingClientRect();
        const image = element
          .querySelector(`.${selector}__header`)!
          .getBoundingClientRect();
        const corner = Number.parseFloat(
          getComputedStyle(element).borderBottomLeftRadius,
        );
        return supported && image.bottom > bounds.bottom - corner - 3 * notch
          ? [element.querySelector(`.${selector}__title`)!.textContent]
          : [];
      });
    }, selector);
    expect(overlappingImages).toEqual([]);
    const title = card.locator(`.${selector}__title a`);
    const tag = card.locator(`.${selector}__tags a`).first();
    await expect(title).toHaveAttribute("href", /.+/);
    await expect(tag).toHaveAttribute("href", /.+/);
    const titleHref = await title.getAttribute("href");
    const tagHref = await tag.getAttribute("href");
    await card.scrollIntoViewIfNeeded();
    await expectTicketPlacement(card);

    const shape = await card.evaluate(
      (element, selector) => ({
        supported: CSS.supports(
          "border-shape",
          "shape(from 0 0, line to 100% 100%, close)",
        ),
        borderShape: getComputedStyle(element, "::after").getPropertyValue(
          "border-shape",
        ),
        imageBottom:
          element.querySelector(`.${selector}__header`)!.getBoundingClientRect()
            .bottom - element.getBoundingClientRect().top,
        corner: Number.parseFloat(
          getComputedStyle(element).borderBottomLeftRadius,
        ),
        height: element.getBoundingClientRect().height,
        anchorSupported:
          CSS.supports("anchor-scope", "--card-ticket-first-tag") &&
          CSS.supports(
            "inset-block-start",
            "anchor(--card-ticket-first-tag center)",
          ),
        tagCenter: (() => {
          const tags = [
            ...element.querySelectorAll(`.${selector}__tags a`),
          ].map((tag) => tag.getBoundingClientRect());
          const first = tags[0]!;
          const second = tags.find((tag) => tag.top > first.top + 1) ?? first;
          return (
            (first.top + first.height / 2 + second.top + second.height / 2) /
              2 -
            element.getBoundingClientRect().top
          );
        })(),
      }),
      selector,
    );
    expect(shape.borderShape.includes("shape(")).toBe(shape.supported);
    const screenshot = await card.screenshot();
    const { data, info } = await sharp(screenshot)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const pixel = (x: number, y: number) =>
      data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3);
    const scale = info.height / shape.height;
    const start = Math.ceil(shape.imageBottom * scale);
    const end = Math.floor((shape.height - shape.corner) * scale);
    const notchY = Array.from(
      { length: Math.max(0, end - start) },
      (_, i) => start + i,
    ).find((y) => !pixel(1, y).equals(pixel(20, y)));
    expect(notchY).toBeDefined();
    expect(
      notchAlignment(
        shape.supported && shape.anchorSupported,
        Math.round(shape.tagCenter * scale),
        start,
        end,
        pixel,
      ),
    ).toBe(true);

    await page.emulateMedia({ forcedColors: "active" });
    await expect
      .poll(() =>
        card.evaluate(
          (element) => getComputedStyle(element, "::after").content,
        ),
      )
      .toBe("none");
    await page.keyboard.press("Tab");
    await tag.focus();
    await expect(tag).toBeFocused();
    await expect(tag).toHaveCSS("outline-width", "2px");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(tagHref!);

    await page.emulateMedia({ forcedColors: "none" });
    await page.goto(path, { waitUntil: "domcontentloaded" });
    const restoredCard = page.locator(`.${selector}`).first();
    await restoredCard.scrollIntoViewIfNeeded();
    const box = await restoredCard.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.click(box!.x + 2, box!.y + notchY! / scale);
    await expect(page).toHaveURL(titleHref!);
  });
}

test("ticket notches follow the first two tag rows as tags wrap and resize", async ({
  page,
}) => {
  for (const [path, selector] of [
    ["/", "post-card"],
    ["/portfolio/", "portfolio-card"],
  ] as const) {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
    const card = page.locator(`.${selector}`).first();
    const tags = card.locator(".tags");
    const tag = card.locator(".tags__link").first();
    await tag.locator("[data-tag-transition-label]").evaluate((label) => {
      label.textContent =
        "An exceptionally long tag that wraps over several lines";
    });
    await tags.evaluate((element) => {
      element.style.maxWidth = "130px";
    });
    expect((await ticketGeometry(card)).rows).toBeGreaterThanOrEqual(3);
    expect((await tag.boundingBox())!.height).toBeGreaterThan(45);
    await expectTicketPlacement(card);
    await tags.evaluate((element) => {
      element.style.maxWidth = "";
      for (const [index, label] of [
        ...element.querySelectorAll("[data-tag-transition-label]"),
      ].entries()) {
        label.textContent = `${index}`;
      }
    });
    await expect.poll(async () => (await ticketGeometry(card)).rows).toBe(1);
    await expectTicketPlacement(card);
  }
});

test("all listing cards track their first two tag rows after resizing", async ({
  page,
}) => {
  for (const [path, selector] of [
    ["/", "post-card"],
    ["/portfolio/", "portfolio-card"],
  ] as const) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
    const cards = page.locator(`.${selector}:has(.tags__link)`);
    await expect(cards.first()).toBeVisible();
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await expect
        .poll(() =>
          cards.evaluateAll((elements) => {
            const supported =
              CSS.supports(
                "border-shape",
                "shape(from 0 0, line to 100% 100%, close)",
              ) &&
              CSS.supports("anchor-scope", "--card-ticket-first-tag") &&
              CSS.supports(
                "inset-block-start",
                "anchor(--card-ticket-first-tag center)",
              );
            return supported
              ? Math.max(
                  ...elements.map((card) => {
                    const bounds = card.getBoundingClientRect();
                    const tags = [...card.querySelectorAll(".tags__link")].map(
                      (tag) => tag.getBoundingClientRect(),
                    );
                    const first = tags[0]!;
                    const second =
                      tags.find((tag) => tag.top > first.top + 1) ?? first;
                    const expected =
                      (first.top +
                        first.height / 2 +
                        second.top +
                        second.height / 2) /
                        2 -
                      bounds.top;
                    const actual =
                      (bounds.height -
                        Number.parseFloat(
                          getComputedStyle(card, "::before").bottom,
                        ) +
                        Number.parseFloat(
                          getComputedStyle(card, "::after").top,
                        )) /
                      2;
                    return Math.abs(actual - expected);
                  }),
                )
              : 0;
          }),
        )
        .toBeLessThan(1);
    }
  }
});

test("ticket cards without tags keep a visible fallback notch", async ({
  page,
}) => {
  await page.goto("/tag/microsoft/", { waitUntil: "domcontentloaded" });
  const cards = page.locator(".post-card");
  await expect(cards).not.toHaveCount(0);
  expect(
    await cards.evaluateAll((elements) =>
      elements.every((element) => element.classList.contains("card--ticket")),
    ),
  ).toBe(true);
  const card = page.locator(".post-card").first();
  await expect(card.locator(".tags__link")).toHaveCount(0);
  const shape = await card.evaluate((element) => ({
    supported: CSS.supports(
      "border-shape",
      "shape(from 0 0, line to 100% 100%, close)",
    ),
    value: getComputedStyle(element, "::after").getPropertyValue(
      "border-shape",
    ),
    clip: getComputedStyle(element, "::after").clipPath,
  }));
  expect(shape.value.includes("shape(")).toBe(shape.supported);
  expect(shape.supported || shape.clip.includes("polygon(")).toBe(true);
});

test("the default ticket does not paint a second rectangular shadow", async ({
  page,
}) => {
  await page.goto("/portfolio/");
  await waitForHydration(page);
  const card = page.locator(".portfolio-card").first();
  await card.scrollIntoViewIfNeeded();
  const before = await card.screenshot({ animations: "disabled" });
  await card.locator(".card__ticket-shadow").evaluate((element) => {
    element.style.boxShadow = "none";
  });
  const after = await card.screenshot({ animations: "disabled" });
  const first = await sharp(before).raw().toBuffer();
  const second = await sharp(after).raw().toBuffer();
  expect(first.equals(second)).toBe(true);
});
