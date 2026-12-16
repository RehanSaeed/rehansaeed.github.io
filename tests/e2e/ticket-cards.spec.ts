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

test("the card shape picker offers 51 distinct rendered shapes", async ({
  page,
}) => {
  await page.goto("/tag/microsoft/");
  await waitForHydration(page);
  const picker = page.getByLabel("Try a card shape");
  const options = await picker
    .locator("option")
    .evaluateAll((elements) =>
      elements.map((element) => (element as HTMLOptionElement).value),
    );
  expect(options).toHaveLength(51);
  expect(options.slice(0, 2)).toEqual(["ticket", "ticket-interlocking"]);
  const card = page.locator(".post-card").first();
  const shapes = new Set<string>();

  for (const option of options) {
    await picker.selectOption(option);
    const shape = await card.evaluate((element) => {
      const style = getComputedStyle(element, "::after");
      return `${style.getPropertyValue("border-shape")}|${style.clipPath}`;
    });
    shapes.add(shape);
  }
  expect(shapes.size).toBe(51);
});

test("interlocking tickets have matching edges and rounded corners", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/tag/microsoft/");
  await waitForHydration(page);
  await page.getByLabel("Try a card shape").selectOption("ticket-interlocking");
  await page.addStyleTag({
    content: `
      .card::before, .card::after { box-shadow: none !important; }
      .card__ticket-shadow { filter: none !important; }
    `,
  });
  const cards = page.locator(".post-card");
  await expect(cards).toHaveCount(2);
  const edges = [];
  for (const card of [cards.first(), cards.last()]) {
    const screenshot = await card.screenshot({ animations: "disabled" });
    const { data, info } = await sharp(screenshot)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const pixel = (x: number, y: number) => {
      const start = (y * info.width + x) * 3;
      return [...data.subarray(start, start + 3)];
    };
    const centre = Math.floor(info.width / 2);
    const side = Math.floor(info.width * 0.05);
    edges.push({
      topCorner: pixel(1, 1),
      topCentre: pixel(centre, 2),
      topSide: pixel(side, 2),
      bottomCorner: pixel(1, info.height - 2),
      bottomCentre: pixel(centre, info.height - 3),
      bottomSide: pixel(side, info.height - 3),
    });
  }
  expect(edges[0]!.topCentre).toEqual(edges[0]!.topSide);
  expect(edges[0]!.topCorner).not.toEqual(edges[0]!.topCentre);
  expect(edges[0]!.bottomCentre).not.toEqual(edges[0]!.bottomSide);
  expect(edges[1]!.topCentre).not.toEqual(edges[1]!.topSide);
  expect(edges[1]!.bottomCentre).toEqual(edges[1]!.bottomSide);
  expect(edges[1]!.bottomCorner).not.toEqual(edges[1]!.bottomCentre);
});

test("shape preview shadows follow the card instead of its rectangular bounds", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto("/portfolio/");
  await waitForHydration(page);
  await page.addStyleTag({
    content: `
      :root { --global-shadow-color: black; }
      .card--ticket.card--shape-preview > .card__ticket-shadow {
        border-shape: none !important;
        transition: none !important;
      }
    `,
  });
  await page.getByLabel("Try a card shape").selectOption("bevel");
  const card = page.locator(".portfolio-card").first();
  await expect(card).toHaveClass(/card--shape-bevel/);
  await card.scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    window.scrollBy(0, 300);
  });
  const box = await card.boundingBox();
  expect(box).not.toBeNull();
  const shadow = card.locator(".card__ticket-shadow");
  const before = await page.screenshot();
  await shadow.evaluate((element) => {
    element.style.visibility = "hidden";
  });
  const after = await page.screenshot();
  const { data: first, info } = await sharp(before)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const second = await sharp(after).removeAlpha().raw().toBuffer();
  const difference = (fraction: number) => {
    const scale = info.width / 1440;
    const y = Math.floor((box!.y + box!.height * fraction) * scale);
    const x = Math.floor(box!.x * scale) - 4;
    const start = (y * info.width + x) * 3;
    return first
      .subarray(start, start + 12)
      .reduce(
        (sum, value, index) => sum + Math.abs(value - second[start + index]!),
        0,
      );
  };
  expect(difference(0.98)).toBeLessThan(3);
  expect(difference(0.5)).toBeGreaterThan(10);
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

for (const [path, selector] of [
  ["/", "post-card"],
  ["/portfolio/", "portfolio-card"],
  ["/tag/microsoft/", "post-card"],
] as const) {
  test(`shape picker changes all listing cards on ${path}`, async ({
    page,
  }) => {
    await page.goto(path);
    await waitForHydration(page);
    const picker = page.getByLabel("Try a card shape");
    const cards = page.locator(`.${selector}`);
    await picker.selectOption("tag-left");
    await expect(cards.first()).toHaveClass(/card--shape-tag-left/);
    expect(
      await cards.evaluateAll((elements) =>
        elements.every((element) =>
          element.classList.contains("card--shape-tag-left"),
        ),
      ),
    ).toBe(true);

    const title = cards.first().locator(`.${selector}__title a`);
    await title.focus();
    await expect(title).toBeFocused();
    await expect(title).toHaveAttribute("href", /.+/);

    await page.emulateMedia({ forcedColors: "active" });
    await expect(
      page.getByText("Shape previews are hidden in high contrast mode."),
    ).toBeVisible();
    await expect
      .poll(() =>
        cards
          .first()
          .evaluate((element) => getComputedStyle(element, "::after").content),
      )
      .toBe("none");
  });
}

test("the chosen shape follows client navigation between listings", async ({
  page,
}) => {
  await page.goto("/");
  await waitForHydration(page);
  await page.getByLabel("Try a card shape").selectOption("tag-left");
  await page.locator(".post-card .tags__link").first().click();
  await expect(page).toHaveURL(/\/tag\//);
  await expect(page.getByLabel("Try a card shape")).toHaveValue("tag-left");
  await page.getByRole("link", { name: "Portfolio", exact: true }).click();
  await expect(page).toHaveURL(/\/portfolio\/$/);
  await expect(page.getByLabel("Try a card shape")).toHaveValue("tag-left");
});
