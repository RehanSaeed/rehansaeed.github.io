import sharp from "sharp";
import { expect, test } from "./fixtures";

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
    expect(!shape.supported || notchY !== undefined).toBe(true);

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
    await page.mouse.click(
      box!.x + 2,
      box!.y + (shape.supported ? notchY! / scale : box!.height / 2),
    );
    await expect(page).toHaveURL(titleHref!);
  });
}
