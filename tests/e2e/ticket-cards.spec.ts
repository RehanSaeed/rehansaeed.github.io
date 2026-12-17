import sharp from "sharp";
import type { Page } from "@playwright/test";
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
          CSS.supports("anchor-scope", "--card-ticket-tag") &&
          CSS.supports("inset-block-start", "anchor(--card-ticket-tag center)"),
        tagCenter: (() => {
          const tag = element
            .querySelector(`.${selector}__tags a:last-child`)!
            .getBoundingClientRect();
          return tag.top + tag.height / 2 - element.getBoundingClientRect().top;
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

test("ticket notches follow the last tag row when a tag wraps", async ({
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
    const tag = card.locator(".tags__link").last();
    await tag.locator("[data-tag-transition-label]").evaluate((label) => {
      label.textContent =
        "An exceptionally long tag that wraps over several lines";
    });
    const geometry = await card.evaluate((element) => {
      const cardBounds = element.getBoundingClientRect();
      const tagBounds = element
        .querySelector(".tags__link:last-child")!
        .getBoundingClientRect();
      const upperEnd =
        cardBounds.height -
        Number.parseFloat(getComputedStyle(element, "::before").bottom);
      const lowerStart = Number.parseFloat(
        getComputedStyle(element, "::after").top,
      );
      return {
        supported:
          CSS.supports(
            "border-shape",
            "shape(from 0 0, line to 100% 100%, close)",
          ) &&
          CSS.supports("anchor-scope", "--card-ticket-tag") &&
          CSS.supports("inset-block-start", "anchor(--card-ticket-tag center)"),
        tagHeight: tagBounds.height,
        tagCenter: tagBounds.top + tagBounds.height / 2 - cardBounds.top,
        notchCenter: (upperEnd + lowerStart) / 2,
      };
    });

    expect(geometry.tagHeight).toBeGreaterThan(45);
    expect(
      geometry.supported
        ? Math.abs(geometry.notchCenter - geometry.tagCenter)
        : 0,
    ).toBeLessThan(1);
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

test("comparison aligns the cutouts with the first and between the first two tag rows", async ({
  page,
}) => {
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/ticket-comparison/", { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
    const cards = page.locator(".ticket-comparison__example .portfolio-card");
    await expect(cards).toHaveCount(2);
    const geometry = await cards.evaluateAll((elements) =>
      elements.map((card) => {
        const bounds = card.getBoundingClientRect();
        const rows = [
          ...new Set(
            [...card.querySelectorAll(".tags__link")].map((tag) => {
              const rect = tag.getBoundingClientRect();
              return rect.top + rect.height / 2 - bounds.top;
            }),
          ),
        ];
        return {
          title: card.querySelector(".portfolio-card__title")?.textContent,
          tags: [...card.querySelectorAll(".tags__link")].map(
            (tag) => tag.textContent,
          ),
          rows,
          notch:
            (bounds.height -
              Number.parseFloat(getComputedStyle(card, "::before").bottom) +
              Number.parseFloat(getComputedStyle(card, "::after").top)) /
            2,
          supported:
            CSS.supports(
              "border-shape",
              "shape(from 0 0, line to 100% 100%, close)",
            ) &&
            CSS.supports("anchor-scope", "--card-ticket-tag") &&
            CSS.supports(
              "inset-block-start",
              "anchor(--card-ticket-tag center)",
            ),
        };
      }),
    );
    expect(geometry[0]!.title).toEqual(geometry[1]!.title);
    expect(geometry[0]!.tags).toEqual(geometry[1]!.tags);
    expect(geometry[0]!.rows).toHaveLength(2);
    expect(geometry[1]!.rows).toHaveLength(2);
    expect(
      geometry[0]!.supported
        ? Math.abs(geometry[0]!.notch - geometry[0]!.rows[0]!)
        : 0,
    ).toBeLessThan(1);
    expect(
      geometry[1]!.supported
        ? Math.abs(
            geometry[1]!.notch -
              (geometry[1]!.rows[0]! + geometry[1]!.rows[1]!) / 2,
          )
        : 0,
    ).toBeLessThan(1);
  }
});
