import { expect, test } from "./fixtures";

const getShapePattern = (supportsShape: boolean) =>
  supportsShape ? /^polygon\(.*100% 50%,.*0(?:px|%) 50%\)$/ : /^(?:none)?$/;

for (const colorScheme of ["light", "dark"] as const) {
  test(`newsletter enhances the panel without changing form interaction (${colorScheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/#newsletter", { waitUntil: "domcontentloaded" });

    const panel = page.locator(".newsletter");
    const supportsShape = await page.evaluate(() =>
      CSS.supports("border-shape", "polygon(0 0, 100% 0, 100% 100%)"),
    );
    await expect(panel).toBeVisible();
    const shape = await panel.evaluate((element) =>
      getComputedStyle(element).getPropertyValue("border-shape"),
    );
    expect(shape).toMatch(getShapePattern(supportsShape));
    await expect(panel).not.toHaveCSS("border-top-left-radius", "0px");

    const email = panel.getByRole("textbox");
    const subscribe = panel.getByRole("button", { name: "Subscribe" });
    await email.click();
    await expect(email).toBeFocused();
    await email.fill("reader@example.com");
    await email.press("Tab");
    await expect(subscribe).toBeFocused();
  });
}

test("newsletter keeps its rounded fallback and tab order in forced colors", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 480, height: 600 });
  await page.goto("/#newsletter", { waitUntil: "domcontentloaded" });

  const panel = page.locator(".newsletter");
  await expect(panel).toHaveCSS("border-shape", /^(?:none)?$/);
  await expect(panel).not.toHaveCSS("border-top-left-radius", "0px");

  const email = panel.getByRole("textbox");
  const subscribe = panel.getByRole("button", { name: "Subscribe" });
  await email.focus();
  await email.press("Tab");
  await expect(subscribe).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(email).toBeFocused();
});
