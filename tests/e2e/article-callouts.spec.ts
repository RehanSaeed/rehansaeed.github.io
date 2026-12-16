import { expect, test } from "./fixtures";

for (const width of [320, 1280]) {
  test(`Article callouts preserve their content and links at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/deep-dive-into-open-telemetry-for-net/", {
      waitUntil: "domcontentloaded",
    });

    const callout = page.locator(".custom-block.tip").filter({
      hasText: "Tags",
    });
    const link = callout.getByRole("link", {
      name: "Open Telemetry specification",
    });
    await expect(link).toBeVisible();
    await link.scrollIntoViewIfNeeded();

    for (const theme of ["light", "dark"]) {
      await page.evaluate((value) => {
        document.documentElement.dataset.theme = value;
      }, theme);
      await link.scrollIntoViewIfNeeded();
      const state = await callout.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        const frame = getComputedStyle(element, "::before");
        const style = getComputedStyle(element);
        return {
          left: bounds.left,
          right: bounds.right,
          accentWidth: Number.parseFloat(style.borderInlineStartWidth),
          frameWidth: Number.parseFloat(frame.width) || 0,
          otherBorders: [
            style.borderBlockStartWidth,
            style.borderInlineEndWidth,
            style.borderBlockEndWidth,
          ].map(Number.parseFloat),
          shape: frame.getPropertyValue("border-shape"),
          supportsShape: CSS.supports(
            "border-shape",
            "polygon(0 0, 100% 0, 100% 100%)",
          ),
        };
      });
      expect(state.left).toBeGreaterThanOrEqual(0);
      expect(state.right).toBeLessThanOrEqual(width);
      expect(state.accentWidth).toBeGreaterThan(0);
      expect(state.otherBorders).toEqual([0, 0, 0]);
      expect(state.shape.includes("polygon")).toBe(state.supportsShape);
      expect(state.frameWidth).toBe(
        Number(state.supportsShape) * state.accentWidth,
      );
      await expect(link).toBeInViewport();
      await link.click({ trial: true });
      await link.focus();
      await expect(link).toBeFocused();
    }

    await page.emulateMedia({ forcedColors: "active" });
    await expect(link).toBeVisible();
    const frameContent = await callout.evaluate(
      (element) => getComputedStyle(element, "::before").content,
    );
    expect(["none", "normal"]).toContain(frameContent);
    await expect(callout).toHaveCSS("border-inline-start-style", "solid");
    await link.focus();
    await expect(link).toBeFocused();
  });
}
