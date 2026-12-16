import { expect, test } from "@playwright/test";

for (const width of [320, 1280]) {
  test(`About portrait stays visible and unobstructed at ${width}px`, async ({
    page,
    baseURL,
  }) => {
    await page.route(
      (url) => url.origin !== new URL(baseURL!).origin,
      (route) => route.abort(),
    );
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/about/", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("button", { name: "Toggle dark/light" }),
    ).toBeEnabled();

    const portrait = page.locator(".about__portrait");
    const image = portrait.getByRole("img", { name: "Muhammad Rehan Saeed" });
    await expect(image).toBeVisible();
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        image.evaluate(
          (element: HTMLImageElement) =>
            element.complete && element.naturalWidth > 0,
        ),
      )
      .toBe(true);

    for (const theme of ["light", "dark"]) {
      await page.evaluate((value) => {
        document.documentElement.dataset.theme = value;
      }, theme);
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          image.evaluate((element) => {
            const bounds = element.getBoundingClientRect();
            return (
              document.elementFromPoint(
                bounds.left + bounds.width / 2,
                bounds.top + bounds.height / 2,
              ) === element
            );
          }),
        )
        .toBe(true);
      const state = await image.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        const picture = element.closest("picture")!;
        const frame = getComputedStyle(picture, "::before");
        return {
          left: bounds.left,
          right: bounds.right,
          ratio: bounds.width / bounds.height,
          shape: frame.getPropertyValue("border-shape"),
          supportsShape: CSS.supports(
            "border-shape",
            "polygon(0 0, 100% 0, 100% 100%)",
          ),
        };
      });
      expect(state.left).toBeGreaterThanOrEqual(0);
      expect(state.right).toBeLessThanOrEqual(width);
      expect(state.ratio).toBeCloseTo(2 / 3, 2);
      expect(state.shape.includes("polygon")).toBe(state.supportsShape);
    }

    await page.emulateMedia({ forcedColors: "active" });
    await expect(image).toBeVisible();
    const frameContent = await portrait.evaluate(
      (element) => getComputedStyle(element, "::before").content,
    );
    expect(["none", "normal"]).toContain(frameContent);

    const socialLink = page.locator(".about__social-links a").first();
    await socialLink.focus();
    await expect(socialLink).toBeFocused();
  });
}
