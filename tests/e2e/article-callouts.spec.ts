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
        const style = getComputedStyle(element);
        const card = element.closest(".card");
        if (!card) {
          throw new Error("Expected article card was not found");
        }
        return {
          left: bounds.left,
          right: bounds.right,
          accentWidth: Number.parseFloat(style.borderInlineStartWidth),
          otherBorders: [
            style.borderBlockStartWidth,
            style.borderInlineEndWidth,
            style.borderBlockEndWidth,
          ].map(Number.parseFloat),
          startRadii: [
            style.borderStartStartRadius,
            style.borderEndStartRadius,
          ],
          endRadii: [style.borderStartEndRadius, style.borderEndEndRadius],
          cardRadius: getComputedStyle(card).borderTopRightRadius,
        };
      });
      expect(state.left).toBeGreaterThanOrEqual(0);
      expect(state.right).toBeLessThanOrEqual(width);
      expect(state.accentWidth).toBeGreaterThan(0);
      expect(state.otherBorders).toEqual([0, 0, 0]);
      expect(state.startRadii).toEqual(["0px", "0px"]);
      expect(Number.parseFloat(state.endRadii[0]!)).toBeGreaterThan(0);
      expect(state.endRadii[0]).toBe(state.endRadii[1]);
      expect(state.endRadii[0]).toBe(state.cardRadius);
      await expect(link).toBeInViewport();
      await link.click({ trial: true });
      await link.focus();
      await expect(link).toBeFocused();
    }

    await page.emulateMedia({ forcedColors: "active" });
    await expect(link).toBeVisible();
    await expect(callout).toHaveCSS("border-inline-start-style", "solid");
    await link.focus();
    await expect(link).toBeFocused();
  });
}

test("Callout variants have rounded end corners and a visible forced-colour border", async ({
  page,
}) => {
  await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });

  for (const kind of ["tip", "warning", "danger"]) {
    const callout = page.locator(`.custom-block.${kind}`).first();
    await expect(callout).toBeVisible();
    const state = await callout.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        accent: style.borderInlineStartStyle,
        color: style.borderInlineStartColor,
        startRadii: [style.borderStartStartRadius, style.borderEndStartRadius],
        endRadii: [style.borderStartEndRadius, style.borderEndEndRadius],
      };
    });
    expect(state.accent).toBe("solid");
    expect(state.color).not.toBe("rgba(0, 0, 0, 0)");
    expect(state.startRadii).toEqual(["0px", "0px"]);
    expect(Number.parseFloat(state.endRadii[0]!)).toBeGreaterThan(0);
    expect(state.endRadii[0]).toBe(state.endRadii[1]);
  }

  const rtl = await page
    .locator(".custom-block.tip")
    .first()
    .evaluate((element) => {
      element.setAttribute("dir", "rtl");
      const style = getComputedStyle(element);
      return {
        left: style.borderTopLeftRadius,
        right: style.borderTopRightRadius,
      };
    });
  expect(Number.parseFloat(rtl.left)).toBeGreaterThan(0);
  expect(rtl.right).toBe("0px");

  await page.emulateMedia({ forcedColors: "active" });
  for (const kind of ["tip", "warning", "danger"]) {
    const callout = page.locator(`.custom-block.${kind}`).first();
    await expect(callout).toHaveCSS("border-inline-start-style", "solid");
  }
});
