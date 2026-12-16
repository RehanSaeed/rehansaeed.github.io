import sharp from "sharp";
import { expect, test } from "./fixtures";

for (const { theme, width } of [
  { theme: "light", width: 1440 },
  { theme: "dark", width: 390 },
] as const) {
  test(`ticket cards preserve navigation and focus in ${theme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

    const card = page.locator(".post-card").first();
    const title = card.locator(".post-card__title a");
    const tag = card.locator(".post-card__tags a").first();
    await expect(title).toHaveAttribute("href", /.+/);
    await expect(tag).toHaveAttribute("href", /.+/);
    const titleHref = await title.getAttribute("href");
    const tagHref = await tag.getAttribute("href");
    await card.scrollIntoViewIfNeeded();

    const shape = await card.evaluate((element) => ({
      supported: CSS.supports(
        "border-shape",
        "shape(from 0 0, line to 100% 100%, close)",
      ),
      borderShape: getComputedStyle(element, "::after").getPropertyValue(
        "border-shape",
      ),
      imageBottom:
        element.querySelector(".post-card__header")!.getBoundingClientRect()
          .bottom - element.getBoundingClientRect().top,
      corner: Number.parseFloat(
        getComputedStyle(element).borderBottomLeftRadius,
      ),
      height: element.getBoundingClientRect().height,
    }));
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
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const restoredCard = page.locator(".post-card").first();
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
