import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const article = "/a-simple-and-fast-object-mapper/";

const hintColors = async (target: Locator) =>
  target.evaluate((element) => {
    const style = getComputedStyle(element, "::before");
    return {
      display: style.display,
      start: style.getPropertyValue("--scroll-hint-start").trim(),
      end: style.getPropertyValue("--scroll-hint-end").trim(),
    };
  });

const expectedHints = async (page: Page) =>
  page.evaluate(() => {
    const supported = CSS.supports("container-type", "scroll-state");
    const accent = getComputedStyle(document.documentElement)
      .getPropertyValue("--global-accent-color")
      .trim();
    const modes = new Map([
      [true, { visible: accent, hidden: "transparent", forced: "none" }],
      [false, { visible: "", hidden: "", forced: "inline" }],
    ]);
    return modes.get(supported)!;
  });

for (const { name, selector, targetSelector } of [
  {
    name: "tables",
    selector: ".post__content table",
    targetSelector: ".post__content table",
  },
  {
    name: "code blocks",
    selector: '.post__content pre[class*="language-"]',
    targetSelector: '.post__content pre[class*="language-"] > code',
  },
]) {
  test(`Tracks horizontal overflow in ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 800 });
    await page.goto(article);
    const scroller = page.locator(selector).first();
    const target = page.locator(targetSelector).first();
    const expected = await expectedHints(page);
    expect(
      await scroller.evaluate(
        (element) => element.scrollWidth - element.clientWidth,
      ),
    ).toBeGreaterThan(2);
    await expect
      .poll(async () => (await hintColors(target)).end)
      .toBe(expected.visible);
    expect((await hintColors(target)).start).toBe(expected.hidden);

    await scroller.focus();
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => scroller.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0);

    await scroller.evaluate((element) => {
      element.scrollLeft = (element.scrollWidth - element.clientWidth) / 2;
    });
    await expect
      .poll(async () => (await hintColors(target)).start)
      .toBe(expected.visible);
    expect((await hintColors(target)).end).toBe(expected.visible);

    await scroller.evaluate((element) => {
      element.scrollLeft = element.scrollWidth;
    });
    await expect
      .poll(async () => (await hintColors(target)).start)
      .toBe(expected.visible);
    await expect
      .poll(async () => (await hintColors(target)).end)
      .toBe(expected.hidden);
    expect(
      await scroller.evaluate((element) => element.scrollLeft),
    ).toBeGreaterThan(0);
    await page.emulateMedia({ forcedColors: "active" });
    await expect
      .poll(async () => (await hintColors(target)).display)
      .toBe(expected.forced);
  });
}

test("Hides hints when content no longer overflows", async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 800 });
  await page.goto(article);
  await expect(page.getByRole("button", { name: "Open search" })).toBeEnabled();
  const scroller = page
    .locator('.post__content pre[class*="language-"]')
    .first();
  const code = scroller.locator("code");
  const expected = await expectedHints(page);
  await scroller.evaluate((element) => {
    element.querySelector("code")!.textContent = "short";
    element.scrollLeft = 0;
  });
  await expect
    .poll(() =>
      scroller.evaluate((element) => element.scrollWidth - element.clientWidth),
    )
    .toBe(0);
  await expect
    .poll(async () => (await hintColors(code)).end)
    .toBe(expected.hidden);
  expect((await hintColors(code)).start).toBe(expected.hidden);
});

test("Tracks logical directions on right-to-left tables", async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 800 });
  await page.goto(article);
  const table = page.locator(".post__content table").first();
  const expected = await expectedHints(page);
  await table.evaluate((element) => {
    element.dir = "rtl";
  });
  await expect
    .poll(async () => (await hintColors(table)).end)
    .toBe(expected.visible);
  expect((await hintColors(table)).start).toBe(expected.hidden);
  await table.evaluate((element) => {
    element.scrollLeft = -element.scrollWidth;
  });
  await expect
    .poll(async () => (await hintColors(table)).start)
    .toBe(expected.visible);
  await expect
    .poll(async () => (await hintColors(table)).end)
    .toBe(expected.hidden);
});
