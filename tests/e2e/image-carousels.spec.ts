import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(
    (url) => url.origin !== new URL(baseURL!).origin,
    (route) => route.fulfill({ status: 204 }),
  );
});

for (const width of [3440, 1440, 640, 375, 320]) {
  test(`Gallery preserves article image sizing and full-bleed rail at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
    const gallery = page
      .getByRole("region", { name: "Image gallery" })
      .filter({ has: page.locator("figure") });
    const track = gallery.getByRole("list", { name: "Gallery images" });
    await expect(track.locator(":scope > li")).toHaveCount(6);
    await expect(gallery.locator(".prose-image").nth(1)).toHaveCSS(
      "transform",
      "none",
    );
    await expect(gallery.locator("figure")).toHaveCount(6);
    const images = await gallery.evaluate((element) =>
      Array.from(element.querySelectorAll("img"), (image) => ({
        src: image.getAttribute("src"),
        width: image.getAttribute("width"),
        height: image.getAttribute("height"),
        loading: image.getAttribute("loading"),
      })),
    );
    expect(new Set(images.map((image) => image.src)).size).toBe(6);
    for (const image of images) {
      expect(image).toMatchObject({
        width: "1600",
        height: "900",
        loading: "lazy",
      });
    }
    await expect(gallery.locator("figcaption").first()).toHaveText(
      "The first gallery image retains its link.",
    );
    await expect(gallery.getByRole("link")).toHaveAttribute(
      "href",
      "/css-general-rules-of-thumb/",
    );
    const normal = page.locator(".post__content > figure img").first();
    const image = gallery.locator("img").first();
    await gallery.scrollIntoViewIfNeeded();
    for (const theme of ["light", "dark"]) {
      await page.evaluate((value) => {
        document.documentElement.dataset.theme = value;
      }, theme);
      const [reference, current, rail, caption, referenceCaption] =
        await Promise.all([
          normal.boundingBox(),
          image.boundingBox(),
          track.boundingBox(),
          gallery.locator("figcaption").first().boundingBox(),
          page
            .locator(".post__content > figure > figcaption")
            .first()
            .boundingBox(),
        ]);
      expect(reference).not.toBeNull();
      expect(current).not.toBeNull();
      expect(rail).not.toBeNull();
      expect(caption).not.toBeNull();
      expect(referenceCaption).not.toBeNull();
      expect(current!.width).toBeCloseTo(reference!.width, 0);
      expect(current!.height).toBeCloseTo(reference!.height, 0);
      expect(current!.x).toBeCloseTo(reference!.x, 0);
      expect(rail!.x).toBeCloseTo(0, 0);
      expect(rail!.width).toBeCloseTo(width, 0);
      expect(caption!.x).toBeCloseTo(referenceCaption!.x, 0);
      expect(caption!.width).toBeCloseTo(referenceCaption!.width, 0);
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
    }
    const next = gallery.getByRole("button", {
      name: "Next image",
      exact: true,
    });
    const previous = gallery.getByRole("button", {
      name: "Previous image",
      exact: true,
    });
    await expect(previous).toHaveCount(0);
    await expect(
      gallery.getByRole("button", {
        name: "Previous image",
        exact: true,
        includeHidden: true,
      }),
    ).toHaveAttribute("aria-disabled", "true");
    await image.hover();
    await expect(next).toHaveCSS(
      "font-size",
      await track.evaluate((element) => getComputedStyle(element).fontSize),
    );
    await next.click();
    await expect(gallery.locator(".carousel__position")).toHaveText(
      "Image 2 of 6",
    );
    for (const index of [3, 4, 5, 6]) {
      await next.click();
      await expect(gallery.locator(".carousel__position")).toHaveText(
        `Image ${index} of 6`,
      );
    }
    await expect(next).toHaveCount(0);
    await expect(
      gallery.getByRole("button", {
        name: "Next image",
        exact: true,
        includeHidden: true,
      }),
    ).toHaveAttribute("aria-disabled", "true");
    await expect(track).toBeFocused();
    await track.press("ArrowRight");
    await expect(gallery.locator(".carousel__position")).toHaveText(
      "Image 6 of 6",
    );
    await track.focus();
    await track.press("Home");
    await expect(gallery.locator(".carousel__position")).toHaveText(
      "Image 1 of 6",
    );
    await track.press("ArrowRight");
    await expect(gallery.locator(".carousel__position")).toHaveText(
      "Image 2 of 6",
    );
    await page.setViewportSize({
      width: width === 320 ? 640 : 320,
      height: 700,
    });
    await gallery.scrollIntoViewIfNeeded();
    await expect(gallery.locator(".carousel__position")).toHaveText(
      "Image 2 of 6",
    );
    await expect(gallery.locator("img").nth(1)).toBeInViewport();
    await expect
      .poll(() =>
        gallery
          .locator("img")
          .nth(1)
          .evaluate((element) => {
            const bounds = element.getBoundingClientRect();
            return Math.abs(bounds.x + bounds.width / 2 - innerWidth / 2);
          }),
      )
      .toBeLessThanOrEqual(1);
    await track.press("End");
    await expect(gallery.locator(".carousel__position")).toHaveText(
      "Image 6 of 6",
    );
    await gallery.getByRole("link").focus();
    await expect(gallery.locator(".carousel__position")).toHaveText(
      "Image 1 of 6",
    );
    await expect(gallery.getByRole("link")).toBeFocused();
    await page.emulateMedia({ forcedColors: "active" });
    await page.keyboard.press("Shift+Tab");
    await expect(track).toBeFocused();
    await expect(track).toHaveCSS("outline-style", "solid");
    await expect(image).toHaveCSS("opacity", "1");
    await gallery.getByRole("button", { name: "Go to image 6 of 6" }).click();
    await expect(gallery.locator(".carousel__position")).toHaveText(
      "Image 6 of 6",
    );
  });
}

test("Carousel image sizing does not depend on the post component's content class", async ({
  page,
}) => {
  await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
  const gallery = page
    .getByRole("region", { name: "Image gallery" })
    .filter({ has: page.locator("figure") });
  const image = gallery.locator("img").first();
  await gallery.scrollIntoViewIfNeeded();
  const before = await image.boundingBox();
  expect(before).not.toBeNull();
  await gallery.evaluate((element) => {
    element.closest(".post__content")!.classList.remove("post__content");
  });
  const after = await image.boundingBox();
  expect(after).not.toBeNull();
  expect(after!.x).toBeCloseTo(before!.x, 0);
  expect(after!.width).toBeCloseTo(before!.width, 0);
  expect(after!.height).toBeCloseTo(before!.height, 0);
});

test("Carousel arrows lift together on hover and keyboard focus and settle when pressed", async ({
  page,
}) => {
  await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const gallery = page
    .getByRole("region", { name: "Image gallery" })
    .filter({ has: page.locator("figure") });
  const secondDot = gallery.getByRole("button", {
    name: "Go to image 2 of 6",
  });
  await secondDot.click();
  await expect(gallery.locator(".carousel__position")).toHaveText(
    "Image 2 of 6",
  );
  const previous = gallery.getByRole("button", { name: "Previous image" });
  const next = gallery.getByRole("button", { name: "Next image" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const theme of ["light", "dark"]) {
    await page.evaluate((value) => {
      document.documentElement.dataset.theme = value;
    }, theme);
    // Keep focus off the arrows so focus-within cannot satisfy the hover check.
    await secondDot.focus();
    await previous.evaluate((element) => {
      element.scrollIntoView({ block: "center", behavior: "instant" });
    });
    for (const control of [previous, next]) {
      const shell = control.locator("..");
      await expect
        .poll(async () => {
          // A layout shift can move the arrow away from the mouse after hover().
          if (
            !(await control.evaluate((element) => element.matches(":hover")))
          ) {
            await control.hover();
          }
          return control.evaluate((element) => ({
            hovered: element.matches(":hover"),
            transform: getComputedStyle(element.parentElement!).transform,
          }));
        })
        .toEqual({ hovered: true, transform: "matrix(1, 0, 0, 1, 0, -2)" });
      await page.mouse.down();
      await expect(control.and(page.locator(":active"))).toHaveCount(1);
      await expect(shell).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
    await previous.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(previous).toBeFocused();
    await expect(previous).toHaveCSS("outline-style", "solid");
    await expect(previous.locator("..")).toHaveCSS(
      "transform",
      "matrix(1, 0, 0, 1, 0, -2)",
    );
    await page.keyboard.press("Tab");
    await expect(next).toBeFocused();
    await expect(next).toHaveCSS("outline-style", "solid");
    await expect(next.locator("..")).toHaveCSS(
      "transform",
      "matrix(1, 0, 0, 1, 0, -2)",
    );
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(next.locator("..")).toHaveCSS("transform", "none");
  await expect(next).toHaveCSS("outline-style", "solid");
  await page.emulateMedia({ forcedColors: "active" });
  await expect(next).toHaveCSS("outline-style", "solid");
  await next.press("Enter");
  await expect(gallery.locator(".carousel__position")).toHaveText(
    "Image 3 of 6",
  );
});

for (const { width, theme } of [
  { width: 1280, theme: "light" },
  { width: 320, theme: "dark" },
] as const) {
  test(`Ripple pagination has accessible targets and keyboard selection at ${width}px in ${theme}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
    await page.evaluate((value) => {
      document.documentElement.dataset.theme = value;
    }, theme);
    await expect(
      page.getByRole("region", { name: "Pagination options" }),
    ).toHaveCount(0);
    const gallery = page
      .getByRole("region", { name: "Image gallery" })
      .filter({ has: page.locator("figure") });
    const pagination = gallery.getByRole("group", { name: "Choose image" });
    const buttons = pagination.getByRole("button");
    await expect(buttons).toHaveCount(6);
    const trackId = await gallery.getByRole("list").getAttribute("id");
    for (let index = 0; index < 6; index++) {
      const control = buttons.nth(index);
      await expect(control).toHaveAccessibleName(
        `Go to image ${index + 1} of 6`,
      );
      await expect(control).toHaveAttribute("aria-controls", trackId!);
      await control.click();
      await expect(control).toHaveAttribute("aria-current", "true");
      await expect(pagination.locator('[aria-current="true"]')).toHaveCount(1);
      await expect(gallery.locator(".carousel__position")).toHaveText(
        `Image ${index + 1} of 6`,
      );
      const bounds = await control.boundingBox();
      expect(bounds).not.toBeNull();
      // Firefox can report an exact 44px layout as 43.999992 after DOMRect subtraction.
      expect(Number(bounds!.width.toFixed(4))).toBeGreaterThanOrEqual(44);
      expect(Number(bounds!.height.toFixed(4))).toBeGreaterThanOrEqual(44);
    }
    const secondDot = pagination.getByRole("button", {
      name: "Go to image 2 of 6",
    });
    await buttons.first().focus();
    const supportsFocusgroup = await page.evaluate(
      () => "focusGroup" in HTMLElement.prototype,
    );
    await expect(
      pagination.getByRole("toolbar", { name: "Choose image" }),
    ).toHaveCount(Number(supportsFocusgroup));
    const navigationKey = ["Tab", "ArrowRight"][Number(supportsFocusgroup)];
    await page.keyboard.press(navigationKey!);
    await expect(secondDot).toBeFocused();
    await expect(buttons.last()).toHaveAttribute("aria-current", "true");
    await page.keyboard.press("Tab");
    expect(
      await pagination.evaluate((element) =>
        element.contains(document.activeElement),
      ),
    ).toBe(!supportsFocusgroup);
    await secondDot.focus();
    await secondDot.press("Enter");
    await expect(gallery.locator(".carousel__position")).toHaveText(
      "Image 2 of 6",
    );
    await expect(secondDot).toHaveAttribute("aria-current", "true");
    await expect(secondDot).toBeFocused();
    await expect(secondDot).toHaveCSS("outline-style", "solid");
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
  });
}

test("Ripple pagination animates a real selection and stops for reduced motion and forced colours", async ({
  page,
}, testInfo) => {
  await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
  const gallery = page
    .getByRole("region", { name: "Image gallery" })
    .filter({ has: page.locator("figure") });
  const pagination = gallery.getByRole("group", { name: "Choose image" });
  const secondDot = pagination.getByRole("button", {
    name: "Go to image 2 of 6",
  });
  await expect(secondDot).toBeVisible();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await pagination.evaluate(async (element) => {
    await Promise.all(
      element
        .getAnimations({ subtree: true })
        .map((animation) => animation.finished),
    );
  });
  await pagination.evaluate((element) => {
    element.addEventListener(
      "animationstart",
      () => {
        for (const animation of element.getAnimations({ subtree: true })) {
          animation.pause();
        }
      },
      { once: true },
    );
  });
  await secondDot.click();
  await expect(secondDot).toHaveAttribute("aria-current", "true");
  await expect
    .poll(() =>
      pagination.evaluate((element) =>
        element
          .getAnimations({ subtree: true })
          .some(
            (animation) =>
              animation instanceof CSSAnimation &&
              animation.animationName === "carousel-pagination-ripple" &&
              animation.playState === "paused",
          ),
      ),
    )
    .toBe(true);
  const samples = await secondDot.evaluate((element) => {
    const ripple = element
      .getAnimations({ subtree: true })
      .find(
        (animation) =>
          animation instanceof CSSAnimation &&
          animation.animationName === "carousel-pagination-ripple",
      )!;
    const marker = element.querySelector(".carousel-pagination__dot")!;
    const snapshot = () => {
      const style = getComputedStyle(marker, "::after");
      return { transform: style.transform, opacity: Number(style.opacity) };
    };
    ripple.currentTime = 0;
    const start = snapshot();
    ripple.currentTime = Number(ripple.effect!.getTiming().duration) / 2;
    return { start, middle: snapshot() };
  });
  expect(samples.middle.transform).not.toBe(samples.start.transform);
  expect(samples.middle.opacity).toBeLessThan(samples.start.opacity);
  await testInfo.attach("ripple-midpoint", {
    body: await pagination.screenshot({ animations: "allow" }),
    contentType: "image/png",
  });
  await testInfo.attach("ripple-animation-samples", {
    body: JSON.stringify(samples, null, 2),
    contentType: "application/json",
  });
  await pagination.evaluate((element) => {
    for (const animation of element.getAnimations({ subtree: true })) {
      animation.finish();
    }
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const thirdDot = pagination.getByRole("button", {
    name: "Go to image 3 of 6",
  });
  await thirdDot.click();
  await expect(thirdDot).toHaveAttribute("aria-current", "true");
  await expect
    .poll(() =>
      pagination.evaluate(
        (element) => element.getAnimations({ subtree: true }).length,
      ),
    )
    .toBe(0);
  await page.emulateMedia({
    reducedMotion: "no-preference",
    forcedColors: "active",
  });
  const firstDot = pagination.getByRole("button", {
    name: "Go to image 1 of 6",
  });
  await secondDot.focus();
  const supportsFocusgroup = await page.evaluate(
    () => "focusGroup" in HTMLElement.prototype,
  );
  await page.keyboard.press(supportsFocusgroup ? "ArrowLeft" : "Shift+Tab");
  await expect(firstDot).toBeFocused();
  await firstDot.press("Enter");
  await expect(firstDot).toHaveAttribute("aria-current", "true");
  await expect(firstDot).toBeFocused();
  await expect(firstDot).toHaveCSS("outline-style", "solid");
  await expect
    .poll(() =>
      pagination.evaluate(
        (element) => element.getAnimations({ subtree: true }).length,
      ),
    )
    .toBe(0);
});

test.describe("Continuous scroll-linked motion", () => {
  test.use({ reducedMotion: "no-preference" });

  for (const width of [3440, 5120]) {
    test(`Every image retains the existing gap at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
      const galleries = page.getByRole("region", { name: "Image gallery" });
      await expect(galleries).toHaveCount(2);
      for (const [galleryIndex, count] of [5, 6].entries()) {
        const gallery = galleries.nth(galleryIndex);
        const gap = await gallery
          .getByRole("list")
          .evaluate((element) =>
            Number.parseFloat(getComputedStyle(element).columnGap),
          );
        expect(gap).toBeGreaterThan(0);
        for (const image of [1, 3, 4, count]) {
          await gallery
            .getByRole("button", { name: `Go to image ${image} of ${count}` })
            .click();
          await expect(gallery.locator(".carousel__position")).toHaveText(
            `Image ${image} of ${count}`,
          );
          await expect
            .poll(() =>
              gallery.evaluate((element) => {
                const boxes = Array.from(
                  element.querySelectorAll("img"),
                  (image) => image.getBoundingClientRect(),
                );
                const track = element.querySelector(".carousel__track")!;
                const expected = Number.parseFloat(
                  getComputedStyle(track).columnGap,
                );
                return Math.max(
                  ...boxes
                    .slice(1)
                    .map((box, index) =>
                      Math.abs(box.left - boxes[index]!.right - expected),
                    ),
                );
              }),
            )
            .toBeLessThan(1);
          await expect
            .poll(() =>
              gallery
                .locator("img")
                .nth(image - 1)
                .evaluate((element) => {
                  const box = element.getBoundingClientRect();
                  return Math.abs(box.left + box.width / 2 - innerWidth / 2);
                }),
            )
            .toBeLessThan(1);
        }
      }
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const gallery of await galleries.all()) {
        await expect(gallery.locator(".prose-image").first()).toHaveCSS(
          "transform",
          "none",
        );
      }
      await page.emulateMedia({
        reducedMotion: "no-preference",
        forcedColors: "active",
      });
      for (const gallery of await galleries.all()) {
        await expect(gallery.locator(".prose-image").first()).toHaveCSS(
          "transform",
          "none",
        );
      }
    });
  }

  test("interpolates scale and opacity before and after the midpoint without waiting for a slide change", async ({
    page,
  }) => {
    await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
    const gallery = page
      .getByRole("region", { name: "Image gallery" })
      .filter({ has: page.locator("figure") });
    const track = gallery.getByRole("list", { name: "Gallery images" });
    await gallery.scrollIntoViewIfNeeded();
    await expect(
      gallery.getByRole("button", { name: "Go to image 1 of 6" }),
    ).toHaveAttribute("aria-current", "true");
    const image = gallery.locator("img").first();
    await image.hover();
    const bounds = await image.boundingBox();
    expect(bounds).not.toBeNull();
    const step = await track.evaluate((element) => {
      const slides = element.querySelectorAll<HTMLElement>(".carousel__slide");
      return (
        slides[1]!.getBoundingClientRect().left -
        slides[0]!.getBoundingClientRect().left
      );
    });
    const x = bounds!.x + bounds!.width * 0.95;
    const y = bounds!.y + bounds!.height * 0.3;
    expect(x - step).toBeGreaterThan(0);
    await page.mouse.move(x, y);
    await expect(
      gallery.getByRole("button", { name: "Next image", exact: true }),
    ).toBeVisible();
    await expect(gallery.locator(".carousel-arrows__shell").last()).toHaveCSS(
      "opacity",
      "1",
    );
    await page.mouse.down();
    const samples = [];
    for (const fraction of [0, 0.02, 0.2, 0.4, 0.6, 0.8, 1]) {
      const left = Math.round(step * fraction);
      const progress = left / step;
      await page.mouse.move(x - left, y);
      await expect
        .poll(() => track.evaluate((element) => element.scrollLeft))
        .toBeCloseTo(left, 0);
      await expect(
        gallery.locator(".carousel-arrows__button:visible"),
      ).toHaveCount(fraction === 0 ? 1 : 0);
      await expect
        .poll(() =>
          track
            .locator(".prose-image")
            .first()
            .evaluate((element) => Number(getComputedStyle(element).opacity)),
        )
        .toBeCloseTo(1 - progress * 0.55, 2);
      const gaps = await track.evaluate((element) => {
        const boxes = Array.from(element.querySelectorAll("img"), (image) =>
          image.getBoundingClientRect(),
        );
        const expected = Number.parseFloat(getComputedStyle(element).columnGap);
        return boxes
          .slice(1)
          .map((box, index) =>
            Math.abs(box.left - boxes[index]!.right - expected),
          );
      });
      expect(Math.max(...gaps)).toBeLessThan(1);
      // Avoid main-world role queries: https://github.com/microsoft/playwright/issues/43967.
      samples.push(
        await track.evaluate((element) =>
          Array.from(element.querySelectorAll(".prose-image"))
            .slice(0, 2)
            .map((image) => {
              const style = getComputedStyle(image);
              return {
                opacity: Number(style.opacity),
                scale: image.getBoundingClientRect().width / image.clientWidth,
              };
            }),
        ),
      );
    }
    const reverseLeft = Math.round(step * 0.65);
    await page.mouse.move(x - reverseLeft, y);
    await expect
      .poll(() => track.evaluate((element) => element.scrollLeft))
      .toBeCloseTo(reverseLeft, 0);
    await track.evaluate((element) => {
      element.addEventListener(
        "pointerup",
        () => {
          element.dataset.releasePosition = String(element.scrollLeft);
        },
        { once: true },
      );
    });
    await page.mouse.up();
    expect(
      Number(await track.getAttribute("data-release-position")),
    ).toBeCloseTo(reverseLeft, 0);
    await expect
      .poll(() => track.evaluate((element) => element.scrollLeft))
      .toBeCloseTo(step, 0);
    expect(samples[0]![0]!.scale).toBeCloseTo(1, 2);
    expect(samples[0]![1]!.scale).toBeCloseTo(0.82, 2);
    expect(samples.at(-1)![0]!.scale).toBeCloseTo(0.82, 2);
    expect(samples.at(-1)![1]!.scale).toBeCloseTo(1, 2);
    for (let index = 1; index < samples.length; index++) {
      expect(samples[index]![0]!.opacity).toBeLessThan(
        samples[index - 1]![0]!.opacity,
      );
      expect(samples[index]![0]!.scale).toBeLessThan(
        samples[index - 1]![0]!.scale,
      );
      expect(samples[index]![1]!.opacity).toBeGreaterThan(
        samples[index - 1]![1]!.opacity,
      );
      expect(samples[index]![1]!.scale).toBeGreaterThan(
        samples[index - 1]![1]!.scale,
      );
    }
    const finishPreviousScroll = () =>
      track.evaluate((element) => {
        element.dispatchEvent(
          new Event("scrollend", {
            bubbles: true,
            cancelable: true,
            composed: true,
          }),
        );
      });
    const penultimate = await track.evaluate((element) => {
      const slides = element.querySelectorAll(".carousel__slide");
      return (
        slides[4]!.getBoundingClientRect().left -
        slides[0]!.getBoundingClientRect().left
      );
    });
    await gallery.getByRole("button", { name: "Go to image 5 of 6" }).click();
    await expect
      .poll(() => track.evaluate((element) => element.scrollLeft))
      .toBeCloseTo(penultimate, 0);
    await gallery.locator("img").nth(4).hover();
    await expect(
      gallery.getByRole("button", { name: "Previous image", exact: true }),
    ).toBeVisible();
    await expect(
      gallery.getByRole("button", { name: "Next image", exact: true }),
    ).toBeVisible();
    await gallery
      .getByRole("button", { name: "Next image", exact: true })
      .click();
    // A prior focus/visibility scroll can finish after smooth navigation starts.
    await finishPreviousScroll();
    // Navigation centres the slide; the integer scrollWidth includes trailing padding.
    await expect
      .poll(() =>
        track.evaluate((element) => {
          const rail = element.getBoundingClientRect();
          const slide = element.lastElementChild!.getBoundingClientRect();
          return Math.abs(
            slide.x + slide.width / 2 - (rail.x + rail.width / 2),
          );
        }),
      )
      .toBeLessThanOrEqual(1);
    await expect(
      gallery.getByRole("button", { name: "Go to image 6 of 6" }),
    ).toHaveAttribute("aria-current", "true");
    await gallery
      .getByRole("button", { name: "Previous image", exact: true })
      .click();
    await finishPreviousScroll();
    await expect
      .poll(() => track.evaluate((element) => element.scrollLeft))
      .toBeCloseTo(penultimate, 0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(track.locator(".prose-image").first()).toHaveCSS(
      "transform",
      "none",
    );
    await expect(track.locator(".prose-image").first()).toHaveCSS(
      "opacity",
      "1",
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(track.locator(".prose-image").first()).toHaveCSS(
      "opacity",
      "0.45",
    );
    await page.emulateMedia({ forcedColors: "active" });
    await expect(track.locator(".prose-image").first()).toHaveCSS(
      "opacity",
      "1",
    );
    await page.emulateMedia({ forcedColors: "none" });
    await expect(track.locator(".prose-image").first()).toHaveCSS(
      "opacity",
      "0.45",
    );
  });

  test("Carousel controls fade across the whole gallery, stay visible with focus and animate both paging states", async ({
    page,
    browserName,
  }) => {
    await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
    const gallery = page
      .getByRole("region", { name: "Image gallery" })
      .filter({ has: page.locator("figure") });
    const shell = gallery.locator(".carousel-arrows__shell").last();
    const image = gallery.locator("img").first();
    const next = gallery.getByRole("button", {
      name: "Next image",
      exact: true,
    });
    const firstDot = gallery.getByRole("button", {
      name: "Go to image 1 of 6",
    });
    await expect(gallery.locator(".carousel-pagination__button")).toHaveCount(
      6,
    );
    await gallery.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await expect(shell).toHaveCSS("opacity", "0");
    await image.evaluate((element) => {
      element.addEventListener(
        "pointerenter",
        () => {
          element
            .closest(".carousel")!
            .querySelector(".carousel-arrows__shell:last-child")!
            .getAnimations()
            .forEach((animation) => {
              animation.pause();
              animation.currentTime = 100;
            });
        },
        { once: true },
      );
    });
    await image.hover();
    const midpoint = await shell.evaluate((element) =>
      Number(getComputedStyle(element).opacity),
    );
    expect(midpoint).toBeGreaterThan(0);
    expect(midpoint).toBeLessThan(1);
    await shell.evaluate((element) => {
      element.getAnimations().forEach((animation) => {
        animation.finish();
      });
    });
    await gallery.locator("figcaption").first().hover();
    await expect(shell).toHaveCSS("opacity", "1");
    await firstDot.hover();
    await expect(shell).toHaveCSS("opacity", "1");
    await gallery.evaluate((element) => {
      element.addEventListener(
        "pointerleave",
        () => {
          element
            .querySelector(".carousel-arrows__shell:last-child")!
            .getAnimations()
            .forEach((animation) => {
              animation.pause();
              animation.currentTime = 100;
            });
        },
        { once: true },
      );
    });
    await page.mouse.move(0, 0);
    const fadeOut = await shell.evaluate((element) =>
      Number(getComputedStyle(element).opacity),
    );
    expect(fadeOut).toBeGreaterThan(0);
    expect(fadeOut).toBeLessThan(1);
    await shell.evaluate((element) => {
      element.getAnimations().forEach((animation) => {
        animation.finish();
      });
    });
    await expect(shell).toHaveCSS("opacity", "0");
    await firstDot.click();
    await firstDot.focus();
    await expect(firstDot).toBeFocused();
    await page.mouse.move(0, 0);
    await expect(shell).toHaveCSS("opacity", "1");
    await expect
      .poll(() =>
        shell.evaluate(
          (element) =>
            getComputedStyle(element).transitionDuration.split(",")[0],
        ),
      )
      .toBe("0s");
    await page.keyboard.press("Shift+Tab");
    await expect(next).toBeFocused();
    await expect(shell).toHaveCSS("opacity", "1");
    await expect
      .poll(() =>
        shell.evaluate(
          (element) =>
            getComputedStyle(element).transitionDuration.split(",")[0],
        ),
      )
      .toBe("0s");
    await next.press("Shift+Tab");
    const link = gallery.getByRole("link");
    const track = gallery.getByRole("list", { name: "Gallery images" });
    /* eslint-disable playwright/no-conditional-in-test, playwright/no-conditional-expect -- Native WebKit link traversal depends on the platform setting. */
    if (
      browserName === "webkit" &&
      !(await link.evaluate((element) => element === document.activeElement))
    ) {
      // WebKit can omit links from Tab navigation according to the platform setting.
      await expect(track).toBeFocused();
      await link.focus();
    }
    /* eslint-enable playwright/no-conditional-in-test, playwright/no-conditional-expect */
    await expect(link).toBeFocused();
    await expect(shell).toHaveCSS("opacity", "1");
    await link.press("Shift+Tab");
    await expect(track).toBeFocused();
    await expect(shell).toHaveCSS("opacity", "1");
    await page.keyboard.press("Shift+Tab");
    await expect(shell).toHaveCSS("opacity", "0");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await image.hover();
    await expect(shell).toHaveCSS("opacity", "1");
    await expect(shell).toHaveCSS("transition-duration", "0s");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.mouse.move(0, 0);
    const activeDotSize = await page.evaluate(() =>
      Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
    );
    const paging = await gallery.evaluate(
      (element) =>
        new Promise<{
          properties: string[];
          midpoint: number[];
          endpoint: number[];
        }>((resolve) => {
          const buttons = element.querySelectorAll<HTMLButtonElement>(
            ".carousel-pagination__button",
          );
          const dots = [buttons[0]!, buttons[1]!].map((button) =>
            button.querySelector("span")!,
          );
          dots.forEach((dot) => dot.getBoundingClientRect());
          const observer = new MutationObserver(() => {
            if (buttons[1]!.getAttribute("aria-current") !== "true") {
              return;
            }
            observer.disconnect();
            const transitions = dots.flatMap((dot) => dot.getAnimations());
            transitions.forEach((transition) => {
              transition.pause();
              transition.currentTime = 100;
            });
            const midpoint = dots.map(
              (dot) => dot.getBoundingClientRect().width,
            );
            transitions.forEach((transition) => {
              transition.currentTime = 200;
            });
            resolve({
              properties: transitions.map((transition) =>
                transition instanceof CSSTransition
                  ? transition.transitionProperty
                  : "other",
              ),
              midpoint,
              endpoint: dots.map((dot) => dot.getBoundingClientRect().width),
            });
          });
          observer.observe(element, {
            attributes: true,
            subtree: true,
            attributeFilter: ["aria-current"],
          });
          buttons[1]!.click();
        }),
    );
    expect(paging.properties).toEqual(
      expect.arrayContaining(["background-color"]),
    );
    for (const width of paging.midpoint) {
      expect(width).toBeGreaterThan(10);
      expect(width).toBeLessThan(activeDotSize);
    }
    expect(paging.endpoint).toEqual([10, activeDotSize]);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await firstDot.click();
    await expect(firstDot).toHaveAttribute("aria-current", "true");
    await expect(firstDot.locator("span")).toHaveCSS(
      "width",
      `${activeDotSize}px`,
    );
    await expect(firstDot.locator("span")).toHaveCSS(
      "transition-duration",
      "0s",
    );
    await expect(
      gallery
        .getByRole("button", { name: "Go to image 2 of 6" })
        .locator("span"),
    ).toHaveCSS("width", "10px");
  });
});

test("Cover Flow arrows fill their targets on hover and focus without losing contrast", async ({
  page,
}) => {
  await page.goto("/ai-learnings-from-upgrading-my-blog/", {
    waitUntil: "domcontentloaded",
  });
  const gallery = page
    .locator(".carousel")
    .filter({ has: page.locator('img[alt*="Currency Converter Pro"]') });
  const image = gallery.locator("img").first();
  const next = gallery.getByRole("button", { name: "Next image", exact: true });
  const track = gallery.getByRole("list", { name: "Gallery images" });
  const firstDot = gallery.getByRole("button", { name: "Go to image 1 of 2" });
  const secondDot = gallery.getByRole("button", { name: "Go to image 2 of 2" });
  const shell = gallery.locator(".carousel-arrows__shell").last();
  const arrows = gallery.getByRole("group", {
    name: "Gallery navigation",
    exact: true,
  });
  const paging = gallery.getByRole("group", {
    name: "Choose image",
    exact: true,
  });
  await expect(
    arrows.getByRole("button", { name: "Next image", exact: true }),
  ).toBeVisible();
  await expect(paging.getByRole("button")).toHaveCount(2);
  await firstDot.focus();
  await page.keyboard.press("Tab");
  await expect(secondDot).toBeFocused();
  for (const name of ["Previous image", "Next image"]) {
    const icon = arrows
      .getByRole("button", { name, exact: true, includeHidden: true })
      .locator("svg.icon");
    await expect(icon).toHaveClass(/iconify--fa-solid/);
    await expect(icon).toHaveAttribute("viewBox", "0 0 448 512");
    await expect(icon).toHaveAttribute("aria-hidden", "true");
    await expect(icon.locator("path")).toHaveCount(1);
  }
  await gallery.scrollIntoViewIfNeeded();
  for (const theme of ["light", "dark"]) {
    await page.evaluate((value) => {
      document.documentElement.dataset.theme = value;
    }, theme);
    await image.hover();
    const [picture, button, hoverColor] = await Promise.all([
      image.boundingBox(),
      next.boundingBox(),
      page.evaluate((theme) => {
        const probe = document.createElement("span");
        probe.style.color =
          theme === "dark"
            ? "var(--global-alternate-accent-color)"
            : "var(--global-accent-color)";
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      }, theme),
    ]);
    expect(picture).not.toBeNull();
    expect(button).not.toBeNull();
    expect(button!.x).toBeGreaterThanOrEqual(picture!.x);
    expect(button!.x + button!.width).toBeLessThanOrEqual(
      picture!.x + picture!.width,
    );
    expect(button!.y).toBeGreaterThanOrEqual(picture!.y);
    expect(button!.y + button!.height).toBeLessThanOrEqual(
      picture!.y + picture!.height,
    );
    await expect(shell).toHaveCSS("background-color", "rgba(0, 0, 0, 0.65)");
    await expect(next).toHaveCSS("color", "rgb(255, 255, 255)");
    await expect(next).toHaveCSS("inline-size", "44px");
    await expect(next).toHaveCSS("block-size", "44px");
    const rootFontSize = await page.evaluate(
      () => getComputedStyle(document.documentElement).fontSize,
    );
    await expect(next).toHaveCSS("font-size", rootFontSize);
    await expect
      .poll(() =>
        next.evaluate((element) =>
          Number.parseFloat(getComputedStyle(element).paddingInlineStart),
        ),
      )
      .toBeCloseTo((Number.parseFloat(rootFontSize) * 3) / 16, 2);
    await next.hover();
    await expect(next).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(next).toHaveCSS("background-clip", "border-box");
    await expect(next).toHaveCSS("color", hoverColor);
    await image.hover();
    await track.press("Tab");
    await expect(next).toBeFocused();
    await expect(next).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(next).toHaveCSS("background-clip", "border-box");
    await expect(next).toHaveCSS("outline-style", "solid");
    await expect(next).toHaveCSS("outline-color", hoverColor);
    await next.press("Shift+Tab");
  }
  await secondDot.click();
  await expect(secondDot).toHaveAttribute("aria-current", "true");
  await expect(firstDot).not.toHaveAttribute("aria-current");
  const rootFontSize = await page.evaluate(() =>
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
  );
  await expect
    .poll(() =>
      secondDot
        .locator("span")
        .evaluate((element) => element.getBoundingClientRect().width),
    )
    .toBeCloseTo(rootFontSize, 1);
  await expect(firstDot.locator("span")).toHaveCSS("width", "10px");
  await expect(firstDot).toHaveCSS("width", "44px");
  await expect(firstDot).toHaveCSS("height", "44px");
  await firstDot.click();
  await page.emulateMedia({ forcedColors: "active" });
  await firstDot.focus();
  await firstDot.press("Tab");
  await expect(secondDot).toBeFocused();
  await expect(secondDot).toHaveCSS("outline-style", "solid");
  const forcedColours = await page.evaluate(() => {
    const probe = document.createElement("span");
    document.body.append(probe);
    probe.style.color = "ButtonText";
    const buttonText = getComputedStyle(probe).color;
    probe.style.color = "Highlight";
    const highlight = getComputedStyle(probe).color;
    probe.remove();
    return {
      buttonText,
      highlight,
      supportsAdjustment: CSS.supports("forced-color-adjust", "none"),
    };
  });
  await expect(firstDot.locator("span")).toHaveCSS(
    "background-color",
    forcedColours.highlight,
  );
  await expect(secondDot.locator("span")).toHaveCSS(
    "background-color",
    forcedColours.buttonText,
  );
  /* eslint-disable playwright/no-conditional-in-test, playwright/no-conditional-expect -- WebKit does not implement this CSS property. */
  if (forcedColours.supportsAdjustment) {
    await expect(secondDot.locator("span")).toHaveCSS(
      "forced-color-adjust",
      "none",
    );
  }
  /* eslint-enable playwright/no-conditional-in-test, playwright/no-conditional-expect */
  await track.focus();
  await track.press("Tab");
  await expect(next).toBeFocused();
  await expect(next).toHaveCSS("border-top-style", "solid");
  await expect(next).toHaveCSS("outline-style", "solid");
  await expect(next).toHaveCSS("background-clip", "content-box");
});

test("Carousel arrows use opaque black with reduced transparency", async ({
  page,
  context,
  browserName,
}) => {
  // eslint-disable-next-line playwright/no-skipped-test -- Reduced transparency emulation requires Chromium's DevTools protocol.
  test.skip(browserName !== "chromium");

  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
  });
  await page.goto("/cheat-sheet/#carousel", { waitUntil: "domcontentloaded" });
  const gallery = page
    .getByRole("region", { name: "Image gallery" })
    .filter({ has: page.locator("figure") });
  const shell = gallery.locator(".carousel-arrows__shell").last();
  await gallery.locator("img").first().hover();
  for (const theme of ["light", "dark"]) {
    await page.evaluate((theme) => {
      document.documentElement.dataset.theme = theme;
    }, theme);
    await expect(shell).toHaveCSS("opacity", "1");
    await expect(shell).toHaveCSS("background-color", "rgb(0, 0, 0)");
  }
});

test.describe("Touch gesture tracking", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 375, height: 812 },
    reducedMotion: "no-preference",
  });
  // eslint-disable-next-line playwright/no-skipped-test -- Firefox cannot create a hasTouch context or dispatch CDP touch gestures.
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "Trusted touch injection requires Chromium's DevTools protocol.",
  );

  test("A held swipe follows the finger before settling, without blocking vertical page scrolling", async ({
    page,
    context,
  }) => {
    await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
    const gallery = page
      .getByRole("region", { name: "Image gallery" })
      .filter({ has: page.locator("figure") });
    const track = gallery.getByRole("list", { name: "Gallery images" });
    await gallery.scrollIntoViewIfNeeded();
    await expect(gallery.locator(".carousel-arrows__shell").last()).toHaveCSS(
      "opacity",
      "1",
    );
    const image = gallery.locator("img").first();
    const bounds = await image.boundingBox();
    expect(bounds).not.toBeNull();
    const x = bounds!.x + bounds!.width * 0.8;
    const y = bounds!.y + bounds!.height * 0.3;
    const session = await context.newCDPSession(page);
    try {
      await expect(
        gallery.getByRole("button", { name: "Next image" }),
      ).toBeVisible();
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      for (const distance of [12, 48, 96, 144, 96]) {
        await session.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: x - distance, y }],
        });
        await expect
          .poll(() => track.evaluate((element) => element.scrollLeft))
          .toBeCloseTo(distance, 0);
        await expect(
          gallery.locator(".carousel-arrows__button:visible"),
        ).toHaveCount(0);
        const opacity = await track
          .locator(".prose-image")
          .first()
          .evaluate((element) => Number(getComputedStyle(element).opacity));
        expect(opacity).toBeLessThan(1);
        expect(opacity).toBeGreaterThan(0.45);
      }
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await expect
        .poll(() => track.evaluate((element) => element.scrollLeft))
        .toBeLessThanOrEqual(1);
      await expect(
        gallery.getByRole("button", { name: "Next image" }),
      ).toHaveCSS("opacity", "1");
      await expect(gallery.locator(".carousel-arrows__shell").last()).toHaveCSS(
        "opacity",
        "1",
      );
      const top = await page.evaluate(() => scrollY);
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      for (const distance of [20, 50, 100]) {
        await session.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x, y: y - distance }],
        });
      }
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await expect
        .poll(() => page.evaluate(() => scrollY))
        .toBeGreaterThan(top);
      await expect
        .poll(() => track.evaluate((element) => element.scrollLeft))
        .toBeLessThanOrEqual(1);
      await gallery.scrollIntoViewIfNeeded();
      await gallery.getByRole("link").tap();
      await expect(page).toHaveURL(/\/css-general-rules-of-thumb\/$/);
    } finally {
      await session.detach();
    }
  });
});

test("Neighbour preview is actually painted beyond the article card, not merely laid out there", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
  const gallery = page
    .getByRole("region", { name: "Image gallery" })
    .filter({ has: page.locator("figure") });
  await gallery.scrollIntoViewIfNeeded();
  await expect(
    gallery.getByRole("button", { name: "Go to image 1 of 6" }),
  ).toHaveAttribute("aria-current", "true");
  await expect
    .poll(() =>
      gallery
        .locator("img")
        .nth(1)
        .evaluate((image) => {
          const bounds = image.getBoundingClientRect();
          const article = image.closest("article")!.getBoundingClientRect();
          const x = Math.min(
            innerWidth - 8,
            Math.max(article.right + 8, bounds.left + 8),
          );
          const y = bounds.top + bounds.height / 2;
          return (
            x > article.right &&
            x < bounds.right &&
            Boolean(document.elementFromPoint(x, y)?.closest(".carousel"))
          );
        }),
    )
    .toBe(true);
});

test("Mouse dragging a linked image scrolls without opening its link, but a normal click still works", async ({
  page,
}) => {
  await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
  const gallery = page
    .getByRole("region", { name: "Image gallery" })
    .filter({ has: page.locator("figure") });
  await expect(gallery).toHaveClass(/carousel--interactive/);
  const image = gallery.locator("img").first();
  await image.hover();
  const bounds = await image.boundingBox();
  expect(bounds).not.toBeNull();
  const x = bounds!.x + bounds!.width * 0.8;
  const y = bounds!.y + bounds!.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - bounds!.width * 0.8, y, { steps: 12 });
  await page.mouse.up();
  await expect(gallery.locator(".carousel__position")).toHaveText(
    "Image 2 of 6",
  );
  await expect(page).toHaveURL(/\/cheat-sheet\/$/);
  await gallery.getByRole("button", { name: "Go to image 1 of 6" }).click();
  await expect(gallery.locator(".carousel__position")).toHaveText(
    "Image 1 of 6",
  );
  await gallery.getByRole("link").click();
  await expect(page).toHaveURL(/\/css-general-rules-of-thumb\/$/);
});

test("Native horizontal scrolling preserves the actual article's adjacent screenshots", async ({
  page,
}) => {
  await page.goto("/ai-learnings-from-upgrading-my-blog/", {
    waitUntil: "domcontentloaded",
  });
  const gallery = page
    .locator(".carousel")
    .filter({ has: page.locator('img[alt*="Currency Converter Pro"]') });
  await expect(gallery.locator("img")).toHaveCount(2);
  await expect(gallery.locator("img").first()).toHaveAttribute(
    "loading",
    "lazy",
  );
  await gallery.scrollIntoViewIfNeeded();
  await gallery.getByRole("list", { name: "Gallery images" }).hover();
  await page.mouse.wheel(1200, 0);
  await expect(gallery.locator(".carousel__position")).toHaveText(
    "Image 2 of 2",
  );
  await expect(
    page.locator('.carousel img[src*="about-page-experiments"]'),
  ).toHaveCount(0);
});

test("Consecutive plain images form a separate carousel without captions or links", async ({
  page,
}) => {
  await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
  const galleries = page.getByRole("region", { name: "Image gallery" });
  await expect(galleries).toHaveCount(2);
  await expect(
    page
      .getByRole("heading", { level: 1 })
      .locator(".heading__text", { hasText: /^Carousel$/ }),
  ).toBeVisible();
  const gallery = galleries.first();
  await expect(gallery.locator("img")).toHaveCount(5);
  const sources = await gallery.evaluate((element) =>
    Array.from(element.querySelectorAll("img"), (image) =>
      image.getAttribute("src"),
    ),
  );
  expect(new Set(sources).size).toBe(5);
  await expect(
    gallery
      .getByRole("list", { name: "Gallery images" })
      .locator(":scope > li"),
  ).toHaveCount(5);
  await expect(gallery.locator("figure, figcaption, a")).toHaveCount(0);
  await gallery.scrollIntoViewIfNeeded();
  await gallery.locator("img").first().hover();
  await gallery
    .getByRole("button", { name: "Next image", exact: true })
    .click();
  await expect(
    gallery.getByRole("button", { name: "Go to image 2 of 5" }),
  ).toHaveAttribute("aria-current", "true");
  await gallery.getByRole("button", { name: "Go to image 5 of 5" }).click();
  await expect(
    gallery.getByRole("button", { name: "Next image", exact: true }),
  ).toHaveCount(0);
  await gallery.getByRole("button", { name: "Go to image 1 of 5" }).click();
  await expect(
    gallery.getByRole("button", { name: "Go to image 1 of 5" }),
  ).toHaveAttribute("aria-current", "true");
});

test.describe("Progressive enhancement", () => {
  test.use({ javaScriptEnabled: false });

  test("Images, captions and links remain available without JavaScript", async ({
    page,
  }) => {
    await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
    const gallery = page
      .getByRole("region", { name: "Image gallery" })
      .filter({ has: page.locator("figure") });
    await expect(gallery.locator("img")).toHaveCount(6);
    await expect(gallery.locator("figcaption")).toHaveCount(6);
    await expect(gallery.getByRole("link")).toHaveAttribute(
      "href",
      "/css-general-rules-of-thumb/",
    );
    await expect(gallery.getByRole("button")).toHaveCount(0);
    const track = gallery.getByRole("list", { name: "Gallery images" });
    await expect(track).toHaveAttribute("tabindex", "0");
    await expect(track).toHaveCSS("overflow-x", "auto");
    await expect(gallery.locator(".prose-image").first()).toHaveCSS(
      "opacity",
      "1",
    );
    const plainGallery = page
      .getByRole("region", { name: "Image gallery" })
      .filter({ hasNot: page.locator("figure") });
    await expect(plainGallery.locator("img")).toHaveCount(5);
    await expect(
      plainGallery.locator("figure, figcaption, a, button"),
    ).toHaveCount(0);
  });
});
