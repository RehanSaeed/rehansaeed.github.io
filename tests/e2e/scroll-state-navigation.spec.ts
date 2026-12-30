import { expect, test } from "./fixtures";

const postPath = "/on-the-etiquette-of-pull-request-comments/";

for (const width of [1200, 1920]) {
  test(`Hides sticky navigation on downward scroll when supported at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(postPath);
    const navigation = page.locator(".navigation");
    await page.locator("body").evaluate((body) => {
      const probe = document.createElement("div");
      probe.className = "scroll-state-probe";
      body.append(probe);
    });
    await page.addStyleTag({
      content: `
      .scroll-state-probe {
        --scroll-state-probe: false;
      }

      @container page-scroll scroll-state(scrolled: bottom) {
        .scroll-state-probe {
          --scroll-state-probe: true;
        }
      }
    `,
    });

    await page.mouse.move(width / 2, 800);
    await page.mouse.wheel(0, 500);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(400);
    const navBottomRelativeToScrollState = async () => {
      const bounds = await navigation.boundingBox();
      const scrollStateProbe = await page
        .locator(".scroll-state-probe")
        .evaluate((element) =>
          getComputedStyle(element)
            .getPropertyValue("--scroll-state-probe")
            .trim(),
        );
      const expectedScrollDirection =
        1 - 2 * Number(scrollStateProbe === "true");
      return (
        ((bounds?.y ?? 0) + (bounds?.height ?? 0)) * expectedScrollDirection
      );
    };
    await expect.poll(navBottomRelativeToScrollState).toBeGreaterThanOrEqual(0);

    await page.mouse.wheel(0, -100);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeLessThan(450);
    await expect
      .poll(async () => (await navigation.boundingBox())?.y)
      .toBeGreaterThanOrEqual(0);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
  });

  test(`Keeps sticky navigation visible with reduced motion at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(postPath);
    const navigation = page.locator(".navigation");
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
      window.scrollTo({ top: 500, behavior: "instant" });
    });
    await expect.poll(async () => (await navigation.boundingBox())?.y).toBe(0);
  });
}

for (const width of [390, 868]) {
  test(`Keeps narrow navigation in document flow at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(postPath);
    const navigation = page.locator(".navigation");
    const initialBounds = await navigation.boundingBox();
    expect(initialBounds).not.toBeNull();

    await page.mouse.move(width / 2, 800);
    await page.mouse.wheel(0, 800);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(700);
    await page.mouse.wheel(0, -100);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeLessThan(750);
    await expect
      .poll(async () => {
        const bounds = await navigation.boundingBox();
        return bounds ? bounds.y + bounds.height : undefined;
      })
      .toBeLessThan(0);
    await expect
      .poll(async () => {
        const bounds = await navigation.boundingBox();
        const scrollY = await page.evaluate(() => window.scrollY);
        return bounds && initialBounds
          ? Math.abs(bounds.y + scrollY - initialBounds.y)
          : undefined;
      })
      .toBeLessThan(1);
  });
}
