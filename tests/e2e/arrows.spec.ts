import { expect, test } from "./fixtures";

test("section dividers use responsive CSS shapes with a mask fallback", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const shape = await page
    .locator(".arrows__arrow")
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element, "::after");
      const bounds = element.getBoundingClientRect();
      return {
        supported: CSS.supports(
          "clip-path",
          "shape(from 0 0, curve to 50% 100% with 20% 0 from origin / 40% 100% from origin, curve to 100% 0 with 60% 100% from origin / 80% 0 from origin, close)",
        ),
        clipPath: style.clipPath,
        maskImage: style.maskImage,
        bounds: {
          width: bounds.width,
          height: bounds.height,
          pseudoTop: Number.parseFloat(style.top),
          pseudoHeight: Number.parseFloat(style.blockSize),
        },
      };
    });

  expect(shape.bounds.width).toBeGreaterThan(0);
  expect(shape.bounds.height).toBeGreaterThan(0);
  expect(shape.bounds.pseudoTop).toBeLessThan(shape.bounds.height);
  expect(shape.bounds.pseudoTop + shape.bounds.pseudoHeight).toBeCloseTo(
    shape.bounds.height * 2,
    1,
  );
  expect(shape.clipPath.includes("shape(")).toBe(shape.supported);
  expect(shape.maskImage === "none").toBe(shape.supported);
  expect(shape.maskImage.includes("data:image/svg+xml")).toBe(!shape.supported);

  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const themedClipPath = await page
      .locator(".arrows__arrow")
      .first()
      .evaluate((element) => getComputedStyle(element, "::after").clipPath);
    expect(themedClipPath.includes("shape(")).toBe(shape.supported);
  }

  await page.emulateMedia({ colorScheme: "dark", forcedColors: "active" });
  const forcedColorsClipPath = await page
    .locator(".arrows__arrow")
    .first()
    .evaluate((element) => getComputedStyle(element, "::after").clipPath);
  expect(forcedColorsClipPath.includes("shape(")).toBe(shape.supported);

  await page.setViewportSize({ width: 1440, height: 900 });
  const wideWidth = await page
    .locator(".arrows__arrow")
    .first()
    .evaluate((element) => element.getBoundingClientRect().width);
  expect(wideWidth).toBeGreaterThan(shape.bounds.width);
});
