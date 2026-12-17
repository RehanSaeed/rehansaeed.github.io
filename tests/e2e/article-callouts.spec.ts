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
        document.documentElement.classList.remove("light", "dark");
        document.documentElement.classList.add(value);
      }, theme);
      await link.scrollIntoViewIfNeeded();
      const state = await callout.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        const frame = getComputedStyle(element, "::before");
        const style = getComputedStyle(element);
        const linkElement = [...element.querySelectorAll("a")].find((item) =>
          item.innerText.includes("Open Telemetry specification"),
        );
        if (!linkElement) {
          throw new Error("Expected callout link was not found");
        }
        const linkBounds = linkElement.getBoundingClientRect();
        return {
          left: bounds.left,
          right: bounds.right,
          accentWidth: Number.parseFloat(style.borderInlineStartWidth),
          otherBorders: [
            style.borderBlockStartWidth,
            style.borderInlineEndWidth,
            style.borderBlockEndWidth,
          ].map(Number.parseFloat),
          shape: frame.getPropertyValue("border-shape"),
          frameContent: frame.content,
          hitTest:
            document.elementFromPoint(
              linkBounds.x + linkBounds.width / 2,
              linkBounds.y + linkBounds.height / 2,
            ) === linkElement,
          supportsShape: CSS.supports(
            "border-shape",
            "shape(from 0 0, line to 100% 0, close)",
          ),
        };
      });
      expect(state.left).toBeGreaterThanOrEqual(0);
      expect(state.right).toBeLessThanOrEqual(width);
      expect(state.accentWidth).toBeGreaterThan(0);
      expect(state.otherBorders).toEqual([0, 0, 0]);
      expect(state.shape.includes("curve")).toBe(state.supportsShape);
      expect(state.frameContent === '""').toBe(state.supportsShape);
      expect(state.hitTest).toBe(true);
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

test("Callout variants use the selected shape and keep their forced-colour fallback", async ({
  page,
}) => {
  await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });

  for (const kind of ["tip", "warning", "danger"]) {
    const callout = page.locator(`.custom-block.${kind}`).first();
    await expect(callout).toBeVisible();
    const state = await callout.evaluate((element) => {
      const style = getComputedStyle(element);
      const surface = getComputedStyle(element, "::before");
      return {
        accent: style.borderInlineStartStyle,
        color: style.borderInlineStartColor,
        shape: surface.getPropertyValue("border-shape"),
        supportsShape: CSS.supports(
          "border-shape",
          "shape(from 0 0, line to 100% 0, close)",
        ),
      };
    });
    expect(state.accent).toBe("solid");
    expect(state.color).not.toBe("rgba(0, 0, 0, 0)");
    expect(state.shape.includes("curve")).toBe(state.supportsShape);
  }

  await page.emulateMedia({ forcedColors: "active" });
  for (const kind of ["tip", "warning", "danger"]) {
    const callout = page.locator(`.custom-block.${kind}`).first();
    await expect(callout).toHaveCSS("border-inline-start-style", "solid");
    expect(
      await callout.evaluate(
        (element) => getComputedStyle(element, "::before").content,
      ),
    ).toMatch(/^(none|normal)$/);
  }
});
