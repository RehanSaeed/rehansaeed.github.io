import { expect, test } from "./fixtures";
import type { Locator } from "@playwright/test";

const hasMatchingTextBackground = (link: Locator) =>
  link.evaluate((element) => {
    const text = element.querySelector<HTMLElement>(
      ".table-of-contents__link-text",
    )!;
    return (
      getComputedStyle(text).backgroundColor ===
      getComputedStyle(element).backgroundColor
    );
  });

test("Opt-in contents links navigate to article headings", async ({ page }) => {
  await page.goto("/css-general-rules-of-thumb/");

  const contents = page.getByRole("navigation", { name: "Contents" });
  await expect(contents).toBeVisible();
  const contentsHeading = contents.getByRole("heading", {
    level: 2,
    name: "Contents",
  });
  await expect(contentsHeading).toBeVisible();
  const articleHeading = page.locator(".post__content h2").first();
  const headingTypography = (heading: Locator) =>
    heading.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        color: style.color,
        fontFamily: style.fontFamily,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        letterSpacing: style.letterSpacing,
        lineHeight: style.lineHeight,
        textShadow: style.textShadow,
      };
    });
  expect(await headingTypography(contentsHeading)).toEqual(
    await headingTypography(articleHeading),
  );
  const section = contents.getByRole("link", {
    name: "Standards",
    exact: true,
  });
  const subsection = contents.getByRole("link", {
    name: "CSS Type Selectors",
    exact: true,
  });
  await expect(section).toHaveAttribute("href", "#standards");
  await expect(subsection).toHaveAttribute("href", "#css-type-selectors");
  await subsection.click();
  await expect(page).toHaveURL(/#css-type-selectors$/);
  await expect(page.locator("#css-type-selectors")).toBeInViewport();

  await page.goto("/ai-gone-rogue/");
  await expect(
    page.getByRole("navigation", { name: "Contents", exact: true }),
  ).toHaveCount(0);
});

test("Contents stays expanded without an internal scrollbar", async ({
  page,
}) => {
  for (const viewport of [
    { width: 320, height: 900 },
    { width: 640, height: 450 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/css-general-rules-of-thumb/");
    const contents = page.getByRole("navigation", { name: "Contents" });
    await expect(contents.getByRole("button")).toHaveCount(0);
    await expect(
      contents.getByRole("link", { name: "Closing Thoughts" }),
    ).toBeVisible();
    const paragraph = page.locator(".post__content p").first();
    const contentsMargin = await contents.evaluate(
      (element) => getComputedStyle(element).marginBlockEnd,
    );
    const paragraphMargin = await paragraph.evaluate(
      (element) => getComputedStyle(element).marginBlockEnd,
    );
    expect(contentsMargin).toBe(paragraphMargin);
    const layout = await contents.evaluate((element) => {
      const content = [
        ...element.querySelectorAll<HTMLElement>(".table-of-contents__content"),
      ].find((item) => getComputedStyle(item).display !== "none");
      if (!content) {
        throw new Error("Visible contents list not found");
      }
      return {
        rootOverflow: getComputedStyle(element).overflowY,
        contentOverflow: getComputedStyle(content).overflowY,
        rootHeight: element.clientHeight,
        rootScrollHeight: element.scrollHeight,
        contentHeight: content.clientHeight,
        contentScrollHeight: content.scrollHeight,
      };
    });
    expect(layout.rootOverflow).toBe("visible");
    expect(layout.contentOverflow).toBe("visible");
    expect(layout.rootScrollHeight).toBeLessThanOrEqual(layout.rootHeight + 1);
    expect(layout.contentScrollHeight).toBeLessThanOrEqual(
      layout.contentHeight + 1,
    );
  }
});

test("The circuit highlight follows hovered and focused links", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1100 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/css-general-rules-of-thumb/");
  const contents = page.getByRole("navigation", { name: "Contents" });
  const first = contents.getByRole("link", { name: "Standards", exact: true });
  const last = contents.getByRole("link", { name: "Closing Thoughts" });
  const marker = contents.locator(".table-of-contents-circuit__marker");
  await expect(contents).toHaveClass(/table-of-contents--adaptive/);
  const track = contents.locator(".table-of-contents-circuit__track");
  await expect(track).toHaveCSS("stroke-width", "4px");
  await expect(track).toHaveCSS("stroke-linecap", "round");
  await expect(marker).toHaveCSS("stroke-linecap", "round");
  await expect(track).toHaveAttribute("d", / Q /);
  const markerTop = () =>
    marker.evaluate((element) => {
      const path = element as SVGPathElement;
      const offset = Number.parseFloat(getComputedStyle(path).strokeDashoffset);
      return path.getPointAtLength(-offset).y;
    });

  await first.hover();
  await expect(marker).toHaveCSS("opacity", "1");
  const firstTop = await first.evaluate(
    (link) =>
      link.getBoundingClientRect().top -
      link.closest("nav")!.getBoundingClientRect().top,
  );
  await expect
    .poll(async () => Math.abs((await markerTop()) - firstTop))
    .toBeLessThan(2);
  await last.hover();
  const expected = await last.evaluate((link) => {
    return (
      link.getBoundingClientRect().top -
      link.closest("nav")!.getBoundingClientRect().top
    );
  });
  await expect
    .poll(async () => Math.abs((await markerTop()) - expected))
    .toBeLessThan(2);
  await first.focus();
  await expect
    .poll(async () => Math.abs((await markerTop()) - firstTop))
    .toBeLessThan(2);
  await last.hover();
  await contents.locator(".table-of-contents__title").hover();
  await expect
    .poll(async () => Math.abs((await markerTop()) - firstTop))
    .toBeLessThan(2);
});

test("Contents labels have space from the circuit and clear hover and focus states", async ({
  page,
}) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ forcedColors: "none" });
    await page.goto("/css-general-rules-of-thumb/");
    const contents = page.getByRole("navigation", { name: "Contents" });
    await expect(contents).toHaveClass(/table-of-contents--adaptive/);

    const gaps: number[] = [];
    for (const name of ["Standards", "CSS Type Selectors"]) {
      const link = contents.getByRole("link", { name, exact: true });
      const gap = await link.evaluate((element) => {
        const nav = element.closest("nav")!;
        const track = nav.querySelector<SVGPathElement>(
          ".table-of-contents-circuit__track",
        )!;
        const text = element.querySelector<HTMLElement>(
          ".table-of-contents__link-text",
        )!;
        const y =
          element.getBoundingClientRect().top -
          nav.getBoundingClientRect().top +
          element.getBoundingClientRect().height / 2;
        let low = 0;
        let high = track.getTotalLength();
        for (let index = 0; index < 20; index++) {
          const middle = (low + high) / 2;
          if (track.getPointAtLength(middle).y < y) {
            low = middle;
          } else {
            high = middle;
          }
        }
        const trackX =
          nav.getBoundingClientRect().left +
          track.getPointAtLength((low + high) / 2).x;
        return text.getBoundingClientRect().left - trackX;
      });
      expect(gap).toBeCloseTo(20, 0);
      gaps.push(gap);
    }
    expect(Math.abs(gaps[0]! - gaps[1]!)).toBeLessThan(0.5);
    const indent = await contents.evaluate((element) => {
      const links = element.querySelectorAll<HTMLElement>(
        ".table-of-contents__link-text",
      );
      return (
        (links[1]!.getBoundingClientRect().left -
          links[0]!.getBoundingClientRect().left) /
        Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
      );
    });
    expect(indent).toBeCloseTo(0.875, 2);

    const first = contents.getByRole("link", {
      name: "Standards",
      exact: true,
    });
    const matchesHighlight = () =>
      first.evaluate((element) => {
        const marker = element
          .closest("nav")!
          .querySelector<SVGPathElement>(".table-of-contents-circuit__marker")!;
        return (
          getComputedStyle(element).color === getComputedStyle(marker).stroke
        );
      });
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      await page.mouse.move(0, 0);
      await first.hover();
      await expect(first).toHaveCSS("text-decoration-line", "none");
      await expect(
        first.locator(".table-of-contents__link-background"),
      ).not.toHaveCSS("fill", "rgba(0, 0, 0, 0)");
      await expect.poll(matchesHighlight).toBe(true);
      await first.focus();
      await page.mouse.move(0, 0);
      await expect(first).toHaveCSS("outline-style", "solid");
      await expect(
        first.locator(".table-of-contents__link-background"),
      ).not.toHaveCSS("fill", "rgba(0, 0, 0, 0)");
      await expect.poll(matchesHighlight).toBe(true);
      await page.emulateMedia({ forcedColors: "active" });
      await expect(first).toHaveCSS("outline-style", "solid");
      await expect.poll(() => hasMatchingTextBackground(first)).toBe(true);
      await page.emulateMedia({ forcedColors: "none" });
      await first.blur();
    }
  }
});

test("Contents highlights follow the circuit through nesting transitions", async ({
  page,
}) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/css-general-rules-of-thumb/", {
      waitUntil: "domcontentloaded",
    });
    const contents = page.getByRole("navigation", { name: "Contents" });
    await expect(contents).toHaveClass(/table-of-contents--adaptive/);
    const link = contents.getByRole("link", {
      name: "Closing Thoughts",
      exact: true,
    });
    await link.hover();
    const geometry = await link.evaluate((element) => {
      const nav = element.closest("nav")!;
      const track = nav.querySelector<SVGPathElement>(
        ".table-of-contents-circuit__track",
      )!;
      const fill = element.querySelector<SVGPathElement>(
        ".table-of-contents__link-background path",
      )!;
      const inverse = fill.getScreenCTM()!.inverse();
      const linkRect = element.getBoundingClientRect();
      const navRect = nav.getBoundingClientRect();
      const at = (offset: number) => {
        const screenY = linkRect.top + offset;
        const y = screenY - navRect.top;
        let low = 0;
        let high = track.getTotalLength();
        for (let index = 0; index < 20; index++) {
          const middle = (low + high) / 2;
          if (track.getPointAtLength(middle).y < y) {
            low = middle;
          } else {
            high = middle;
          }
        }
        const trackX =
          navRect.left + track.getPointAtLength((low + high) / 2).x;
        low = navRect.left;
        high = linkRect.right;
        for (let index = 0; index < 20; index++) {
          const middle = (low + high) / 2;
          const point = new DOMPoint(middle, screenY).matrixTransform(inverse);
          if (fill.isPointInFill(point)) {
            high = middle;
          } else {
            low = middle;
          }
        }
        return { edge: high, gap: high - trackX };
      };
      return { upper: at(2), middle: at(10) };
    });
    expect(geometry.upper.edge - geometry.middle.edge).toBeGreaterThan(4);
    expect(geometry.upper.gap).toBeGreaterThan(4);
    expect(geometry.middle.gap).toBeGreaterThan(4);
    expect(Math.abs(geometry.upper.gap - geometry.middle.gap)).toBeLessThan(5);
  }
});

test("Contents labels have room inside highlights without crowding the circuit", async ({
  page,
}) => {
  await page.goto("/css-general-rules-of-thumb/", {
    waitUntil: "domcontentloaded",
  });
  const contents = page.getByRole("navigation", { name: "Contents" });
  await expect(contents).toHaveClass(/table-of-contents--adaptive/);
  for (const name of ["Layout", "HTML", "Closing Thoughts"]) {
    const link = contents.getByRole("link", { name, exact: true });
    await link.hover();
    const spacing = await link.evaluate((element) => {
      const nav = element.closest("nav")!;
      const track = nav.querySelector<SVGPathElement>(
        ".table-of-contents-circuit__track",
      )!;
      const fill = element.querySelector<SVGPathElement>(
        ".table-of-contents__link-background path",
      )!;
      const text = element.querySelector<HTMLElement>(
        ".table-of-contents__link-text",
      )!;
      const bounds = element.getBoundingClientRect();
      const navBounds = nav.getBoundingClientRect();
      const y = bounds.top + bounds.height / 2;
      const pathY = y - navBounds.top;
      let low = 0;
      let high = track.getTotalLength();
      for (let index = 0; index < 20; index++) {
        const middle = (low + high) / 2;
        if (track.getPointAtLength(middle).y < pathY) {
          low = middle;
        } else {
          high = middle;
        }
      }
      const trackX =
        navBounds.left + track.getPointAtLength((low + high) / 2).x;
      const inverse = fill.getScreenCTM()!.inverse();
      low = navBounds.left;
      high = bounds.right;
      for (let index = 0; index < 20; index++) {
        const middle = (low + high) / 2;
        if (
          fill.isPointInFill(new DOMPoint(middle, y).matrixTransform(inverse))
        ) {
          high = middle;
        } else {
          low = middle;
        }
      }
      return {
        inset: text.getBoundingClientRect().left - high,
        circuitGap:
          high -
          trackX -
          Number.parseFloat(getComputedStyle(track).strokeWidth) / 2,
      };
    });
    expect(spacing.inset).toBeCloseTo(14, 0);
    expect(spacing.circuitGap).toBeCloseTo(4, 0);
  }
});

test("Contents link text changes colour immediately on hover and press", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/css-general-rules-of-thumb/");
  const contents = page.getByRole("navigation", { name: "Contents" });
  const link = contents.getByRole("link", { name: "Standards", exact: true });
  const colorTransitions = () =>
    link.evaluate(
      (element) =>
        element
          .getAnimations()
          .filter(
            (animation) =>
              animation instanceof CSSTransition &&
              animation.transitionProperty === "color",
          ).length,
    );

  await link.hover();
  expect(await colorTransitions()).toBe(0);
  expect(
    await link.evaluate((element) => {
      const marker = element
        .closest("nav")!
        .querySelector<SVGPathElement>(".table-of-contents-circuit__marker")!;
      return (
        getComputedStyle(element).color === getComputedStyle(marker).stroke
      );
    }),
  ).toBe(true);

  await page.mouse.down();
  expect(await colorTransitions()).toBe(0);
  await page.mouse.up();
});

test("Contents links show a distinct pressed state while the mouse is held", async ({
  page,
}) => {
  const link = page
    .getByRole("navigation", { name: "Contents" })
    .getByRole("link", { name: "Standards", exact: true });
  const visualState = () =>
    link.evaluate((element) => {
      const style = getComputedStyle(element);
      const background = element.querySelector<SVGElement>(
        ".table-of-contents__link-background",
      )!;
      return {
        background:
          style.backgroundColor === "rgba(0, 0, 0, 0)"
            ? getComputedStyle(background).fill
            : style.backgroundColor,
        outline: style.outlineStyle,
      };
    });
  const contrast = () =>
    link.evaluate((element) => {
      const style = getComputedStyle(element);
      const background = element.querySelector<SVGElement>(
        ".table-of-contents__link-background",
      )!;
      const luminance = (color: string) => {
        const channels = color
          .match(/[\d.]+/g)!
          .slice(0, 3)
          .map(Number);
        const linear = channels.map((channel) => {
          const value = channel / 255;
          return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
      };
      const foreground = luminance(style.color);
      const backgroundColor =
        style.backgroundColor === "rgba(0, 0, 0, 0)"
          ? getComputedStyle(background).fill
          : style.backgroundColor;
      const backgroundLuminance = luminance(backgroundColor);
      return (
        (Math.max(foreground, backgroundLuminance) + 0.05) /
        (Math.min(foreground, backgroundLuminance) + 0.05)
      );
    });

  for (const colorScheme of ["light", "dark"] as const) {
    for (const forcedColors of ["none", "active"] as const) {
      await page.emulateMedia({ colorScheme, forcedColors });
      await page.goto("/css-general-rules-of-thumb/");
      await link.hover();
      const hoverState = await visualState();
      await page.mouse.down();
      await expect.poll(visualState).not.toEqual(hoverState);
      await expect(link).toHaveCSS("opacity", "1");
      await expect.poll(contrast).toBeGreaterThanOrEqual(4.5);
      await page.mouse.up();
      await expect(page).toHaveURL(/#standards$/);
    }
  }
});

test("Wrapped contents links keep their circuit aligned after resizing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/cheat-sheet/");
  const contents = page.getByRole("navigation", { name: "Contents" });
  await expect(contents).toHaveClass(/table-of-contents--adaptive/);
  const link = contents.getByRole("link", {
    name: "Heading 5 Heading 5 Heading 5 Heading 5",
    exact: true,
  });
  const text = link.locator(".table-of-contents__link-text");
  await expect(text).toHaveCSS("white-space", "normal");
  expect(
    await text.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);
  expect((await link.boundingBox())!.height).toBeGreaterThan(28);

  for (const width of [320, 1280, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await link.focus();
    await expect
      .poll(() =>
        contents.evaluate((root) => {
          const target = root.querySelector<HTMLElement>(
            ".table-of-contents__link:focus",
          );
          const marker = root.querySelector<SVGPathElement>(
            ".table-of-contents-circuit__marker",
          );
          if (!target || !marker) {
            return Number.POSITIVE_INFINITY;
          }
          const offset = Number.parseFloat(
            getComputedStyle(marker).strokeDashoffset,
          );
          return Math.abs(
            marker.getPointAtLength(-offset).y -
              (target.getBoundingClientRect().top -
                root.getBoundingClientRect().top),
          );
        }),
      )
      .toBeLessThan(2);
  }
});

test("The circuit aligns with the article edge and every heading depth", async ({
  page,
}) => {
  await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
  const contents = page.getByRole("navigation", { name: "Contents" });
  await expect(contents).toHaveClass(/table-of-contents--adaptive/);

  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() =>
        contents.evaluate((nav) => {
          const track = nav.querySelector<SVGPathElement>(
            ".table-of-contents-circuit__track",
          )!;
          const title = nav.querySelector<HTMLElement>(
            ".table-of-contents__title",
          )!;
          const navBounds = nav.getBoundingClientRect();
          const firstPoint = track.getPointAtLength(0);
          const railEdge =
            navBounds.left +
            firstPoint.x -
            Number.parseFloat(getComputedStyle(track).strokeWidth) / 2;
          const links = [
            ...nav.querySelectorAll<HTMLElement>(".table-of-contents__link"),
          ].slice(0, 6);
          if (
            links.length < 6 ||
            !links[5]!.textContent.startsWith("Heading 6")
          ) {
            return Number.POSITIVE_INFINITY;
          }
          const offsets = links.map((link) => {
            const text = link.querySelector<HTMLElement>(
              ".table-of-contents__link-text",
            )!;
            const bounds = link.getBoundingClientRect();
            const y = bounds.top + bounds.height / 2 - navBounds.top;
            let low = 0;
            let high = track.getTotalLength();
            for (let index = 0; index < 20; index++) {
              const middle = (low + high) / 2;
              if (track.getPointAtLength(middle).y < y) {
                low = middle;
              } else {
                high = middle;
              }
            }
            return (
              text.getBoundingClientRect().left -
              navBounds.left -
              track.getPointAtLength((low + high) / 2).x
            );
          });
          return Math.max(
            Math.abs(title.getBoundingClientRect().left - railEdge),
            ...offsets.map((offset) => Math.abs(offset - 20)),
          );
        }),
      )
      .toBeLessThan(0.5);
  }
});

test("Deeply nested contents links retain hierarchy and interaction states", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
  const contents = page.getByRole("navigation", { name: "Contents" });
  await expect(contents).toHaveClass(/table-of-contents--adaptive/);
  const link = contents.getByRole("link", {
    name: "Heading 6 Heading 6 Heading 6 Heading 6",
    exact: true,
  });
  expect(
    await link.evaluate((element) => {
      let depth = 0;
      let list = element.closest("ul");
      while (list) {
        depth++;
        list = list.parentElement?.closest("ul") ?? null;
      }
      return depth;
    }),
  ).toBe(6);

  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, forcedColors: "none" });
    await link.hover();
    const background = link.locator(".table-of-contents__link-background");
    await expect(background).not.toHaveCSS("fill", "rgba(0, 0, 0, 0)");
    expect(
      await link.evaluate((element) => {
        const path = element.querySelector<SVGPathElement>(
          ".table-of-contents__link-background path",
        )!;
        const text = element.querySelector<HTMLElement>(
          ".table-of-contents__link-text",
        )!;
        const bounds = element.getBoundingClientRect();
        const edge = text.getBoundingClientRect().left - 14;
        const y = bounds.top + bounds.height / 2;
        const inverse = path.getScreenCTM()!.inverse();
        const contains = (x: number) =>
          path.isPointInFill(new DOMPoint(x, y).matrixTransform(inverse));
        return contains(edge + 1) && !contains(edge - 1);
      }),
    ).toBe(true);
    const hoverFill = await background.evaluate(
      (element) => getComputedStyle(element).fill,
    );
    await page.mouse.down();
    await expect(background).not.toHaveCSS("fill", hoverFill);
    const pressedFill = await background.evaluate(
      (element) => getComputedStyle(element).fill,
    );
    await page.mouse.move(0, 0);
    // Cancel the native link drag before releasing the button. Otherwise
    // WebKit consumes mouseup and reports the next press as a pointermove.
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(background).not.toHaveCSS("fill", pressedFill);
    await contents
      .getByRole("link", { name: "Heading 5 Heading 5 Heading 5 Heading 5" })
      .focus();
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    await expect(link).toHaveCSS("outline-style", "solid");
    await page.emulateMedia({ forcedColors: "active" });
    await expect(link).toHaveCSS("outline-style", "solid");
    await link.hover();
    await page.mouse.down();
    await expect(link).toHaveCSS("outline-style", "dashed");
    await expect.poll(() => hasMatchingTextBackground(link)).toBe(true);
    await page.mouse.move(0, 0);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(link).toHaveCSS("outline-style", "solid");
  }
  const layout = await contents.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth,
  }));
  expect(layout.page).toBeLessThanOrEqual(layout.viewport);
  await link.click();
  await expect(page).toHaveURL(/#heading-6-heading-6-heading-6-heading-6$/);
  await expect(
    page.locator("#heading-6-heading-6-heading-6-heading-6"),
  ).toBeInViewport();
});

test("Contents identifies the current heading while scrolling", async ({
  page,
}) => {
  await page.goto("/css-general-rules-of-thumb/");
  const contents = page.getByRole("navigation", { name: "Contents" });
  await expect(contents).toHaveClass(/table-of-contents--adaptive/);
  const heading = page.locator("#css-type-selectors");
  await heading.evaluate((element) => {
    window.scrollTo(
      0,
      window.scrollY + element.getBoundingClientRect().top - 100,
    );
  });
  await expect(
    contents.getByRole("link", { name: "CSS Type Selectors", exact: true }),
  ).toHaveAttribute("aria-current", "location");
});

for (const { path, link, fragment } of [
  {
    path: "/gitattributes-best-practices/",
    link: "Line Endings",
    fragment: "line-endings",
  },
  {
    path: "/nginx-asp-net-core-depth/",
    link: "About NGINX",
    fragment: "about-nginx",
  },
  {
    path: "/cheat-sheet/",
    link: "Heading 5 Heading 5 Heading 5 Heading 5",
    fragment: "heading-5-heading-5-heading-5-heading-5",
  },
]) {
  test(`Contents includes the correct headings on ${path}`, async ({
    page,
  }) => {
    await page.goto(path);
    const contents = page.getByRole("navigation", { name: "Contents" });
    const headingLink = contents.getByRole("link", { name: link, exact: true });
    await expect(headingLink).toHaveAttribute("href", `#${fragment}`);
    await expect(page.locator(`[id="${fragment}"]`)).toHaveCount(1);
    await headingLink.click();
    await expect(page).toHaveURL(new RegExp(`#${fragment}$`));
  });
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`Contents remains usable on a narrow screen in ${colorScheme} mode and forced colours`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.emulateMedia({ colorScheme });
    await page.goto("/css-general-rules-of-thumb/");

    const contents = page.getByRole("navigation", { name: "Contents" });
    const firstLink = contents.getByRole("link", { name: "Standards" });
    await expect(firstLink).toBeVisible();
    await firstLink.focus();
    await expect(firstLink).toBeFocused();
    const layout = await contents.evaluate(() => ({
      viewportWidth: document.documentElement.clientWidth,
      pageWidth: document.documentElement.scrollWidth,
    }));
    expect(layout.pageWidth).toBeLessThanOrEqual(layout.viewportWidth);

    await page.emulateMedia({ forcedColors: "active" });
    await expect(firstLink).toBeVisible();
  });
}
