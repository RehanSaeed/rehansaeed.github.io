import { expect, test } from "@playwright/test";

const preview = "/parallax-preview/";
const image = ".parallax-preview__photo .parallax-image img";
const effect = ".parallax-preview__photo img-auto-parallax";
const waitForHydration = (page: import("@playwright/test").Page) =>
  page.waitForFunction(
    () =>
      !!document.querySelector<HTMLElement & { __vue_app__?: unknown }>(
        "#__nuxt",
      )?.__vue_app__,
  );

test("the responsive image is available without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  const page = await context.newPage();
  await page.goto(preview);
  const fallback = page.locator(image);
  await expect(fallback).toBeVisible();
  await expect(fallback).toHaveAttribute(
    "alt",
    "A seagull overlooking the sea, seen through an arched window",
  );
  await expect(page.locator(".parallax-preview__photo source")).not.toHaveCount(
    0,
  );
  const hero = page.getByRole("img", {
    name: "A person reviews web pages at a desk while a black cat plays beside a basket",
  });
  await expect(hero).toBeVisible();
  await expect(hero).toHaveAttribute(
    "alt",
    "A person reviews web pages at a desk while a black cat plays beside a basket",
  );
  await expect(page.locator("img-auto-parallax")).toHaveCount(0);
  await context.close();
});

test("the hero moves separate planes and respects reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(preview);
  const hero = page.locator(".parallax-preview__hero");
  const image = hero.getByRole("img", {
    name: "A person reviews web pages at a desk while a black cat plays beside a basket",
  });
  const layered = hero.locator(".layered-hero");
  const planes = layered.locator(".layered-hero__plane");
  await expect(image).toBeVisible();
  await expect(layered).toHaveClass(/layered-hero--active/);
  await expect(planes).toHaveCount(3);
  await expect(planes.locator("img[alt='']")).toHaveCount(3);
  await expect(planes.nth(0).locator("img")).toHaveAttribute(
    "src",
    "/images/parallax/ai-hero-desk-1696x954.png",
  );
  await expect(planes.nth(2).locator("img")).toHaveAttribute(
    "src",
    "/images/parallax/ai-hero-person-chair-1696x954.png",
  );
  await layered.scrollIntoViewIfNeeded();
  const bounds = await layered.boundingBox();
  expect(bounds).not.toBeNull();
  const positions = () =>
    planes.evaluateAll((elements) =>
      elements.map(
        (element) => new DOMMatrix(getComputedStyle(element).transform).m41,
      ),
    );
  await page.mouse.move(bounds!.x + bounds!.width * 0.1, bounds!.y + 10);
  await expect.poll(async () => (await positions())[0]).toBeGreaterThan(0);
  await expect.poll(async () => (await positions())[1]).toBeLessThan(0);
  await expect.poll(async () => (await positions())[2]).toBeLessThan(0);
  await page.mouse.move(bounds!.x + bounds!.width * 0.9, bounds!.y + 10);
  await expect.poll(async () => (await positions())[0]).toBeLessThan(0);
  await expect.poll(async () => (await positions())[1]).toBeGreaterThan(0);
  await expect.poll(async () => (await positions())[2]).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(planes).toHaveCount(0);
  await expect(image).toBeVisible();
});

test("a failed hero layer leaves the original image visible", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/images/parallax/ai-hero-person-chair-*", (route) =>
    route.abort(),
  );
  const failedRequest = page.waitForEvent("requestfailed", {
    predicate: (request) => request.url().includes("ai-hero-person-chair-"),
  });
  await page.goto(preview);
  await failedRequest;
  const hero = page.locator(".parallax-preview__hero");
  await expect(hero.locator(".layered-hero__plane")).toHaveCount(0);
  await expect(
    hero.getByRole("img", {
      name: "A person reviews web pages at a desk while a black cat plays beside a basket",
    }),
  ).toBeVisible();
});

test("the preview is not included in public discovery", async ({ request }) => {
  for (const path of ["/sitemap.xml", "/sitemap.md", "/llms-full.txt"]) {
    const response = await request.get(path);
    expect(response.ok()).toBe(true);
    expect(await response.text()).not.toContain("/parallax-preview");
  }
});

test("keeps the original image without WebGPU", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "gpu", {
      configurable: true,
      value: undefined,
    });
  });
  await page.goto(preview);
  await waitForHydration(page);
  await expect(page.locator(image)).toBeVisible();
  await expect(page.locator(effect)).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator(effect)).toHaveCount(0);
});

test("does not enhance in an insecure context", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "gpu", { configurable: true, value: {} });
    Object.defineProperty(window, "isSecureContext", {
      configurable: true,
      value: false,
    });
  });
  await page.goto(preview);
  await waitForHydration(page);
  await expect(page.locator(image)).toBeVisible();
  await expect(page.locator(effect)).toHaveCount(0);
});

test("enhances only the pilot and restores the fallback when motion is reduced or rendering fails", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "gpu", { configurable: true, value: {} });
    customElements.define(
      "img-auto-parallax",
      class extends HTMLElement {
        connectedCallback() {
          this.dataset.state = "ready";
        }
      },
    );
  });
  const modelRequests: string[] = [];
  page.on("request", (request) => {
    if (/\.onnx(?:[?#]|$)|onnxruntime/i.test(request.url())) {
      modelRequests.push(request.url());
    }
  });
  await page.goto(preview);
  const fallback = page.locator(image);
  const enhancement = page.locator(effect);
  await fallback.scrollIntoViewIfNeeded();
  await expect(enhancement).toHaveAttribute("data-state", "ready");
  await expect(enhancement).toHaveAttribute("aria-hidden", "true");
  await expect(enhancement).not.toHaveAttribute("tabindex");
  await expect(enhancement).toHaveAttribute(
    "src-depth",
    "/images/parallax/arch-window-depth.svg",
  );
  await expect(enhancement).toHaveAttribute(
    "src",
    await fallback.evaluate((node: HTMLImageElement) => node.currentSrc),
  );
  await expect(enhancement).toHaveCSS("opacity", "1");
  await enhancement.evaluate((node) => {
    node.dataset.state = "error";
  });
  await expect(enhancement).toHaveCSS("opacity", "0");
  await expect(fallback).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(enhancement).toHaveCount(0);
  expect(modelRequests).toEqual([]);
});

test("a real WebGPU adapter renders the depth map without downloading a model when available", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const modelRequests: string[] = [];
  page.on("request", (request) => {
    if (/\.onnx(?:[?#]|$)|onnxruntime/i.test(request.url())) {
      modelRequests.push(request.url());
    }
  });
  await page.goto(preview);
  const supported = await page.evaluate(async () => {
    const gpu: unknown = Reflect.get(navigator, "gpu");
    if (!gpu) {
      return false;
    }
    return Boolean(await navigator.gpu.requestAdapter());
  });
  // WebGPU is optional and is unavailable on some browser and CI hosts.
  // eslint-disable-next-line playwright/no-skipped-test
  test.skip(!supported, "No WebGPU adapter is available in this browser.");
  for (const figure of [".parallax-preview__photo"]) {
    const enhancement = page.locator(`${figure} img-auto-parallax`);
    await page.locator(`${figure} img`).scrollIntoViewIfNeeded();
    await expect(enhancement).toHaveAttribute("data-state", "ready");
    const bounds = await enhancement.boundingBox();
    expect(bounds).not.toBeNull();
    const viewport = page.viewportSize();
    expect(viewport).not.toBeNull();
    const visibleTop = Math.max(bounds!.y, 0);
    const visibleBottom = Math.min(
      bounds!.y + bounds!.height,
      viewport!.height,
    );
    await page.mouse.move(
      bounds!.x + bounds!.width * 0.9,
      (visibleTop + visibleBottom) / 2,
    );
    await expect
      .poll(() =>
        enhancement.evaluate((node) =>
          Number.parseFloat(
            getComputedStyle(node).getPropertyValue("--img-auto-parallax-x"),
          ),
        ),
      )
      .toBeGreaterThan(0.1);
  }
  expect(modelRequests).toEqual([]);
});
