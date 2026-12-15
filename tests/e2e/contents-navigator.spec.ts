import { expect, test } from "./fixtures";

test("Opt-in contents links navigate to article headings", async ({ page }) => {
  await page.goto("/css-general-rules-of-thumb/");

  const contents = page.getByRole("navigation", { name: "Contents" });
  await expect(contents).toBeVisible();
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
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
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
        ...element.querySelectorAll<HTMLElement>(
          ".contents-navigator__content",
        ),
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
  const marker = contents.locator(".contents-navigator__marker");
  await expect(contents).toHaveClass(/contents-navigator--adaptive/);
  const track = contents.locator(".contents-navigator__track");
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
});

test("Contents labels have space from the circuit and clear hover and focus states", async ({
  page,
}) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ forcedColors: "none" });
    await page.goto("/css-general-rules-of-thumb/");
    const contents = page.getByRole("navigation", { name: "Contents" });
    await expect(contents).toHaveClass(/contents-navigator--adaptive/);

    const gaps: number[] = [];
    for (const name of ["Standards", "CSS Type Selectors"]) {
      const link = contents.getByRole("link", { name, exact: true });
      const gap = await link.evaluate((element) => {
        const nav = element.closest("nav")!;
        const track = nav.querySelector<SVGPathElement>(
          ".contents-navigator__track",
        )!;
        const text = element.querySelector<HTMLElement>(
          ".contents-navigator__link-text",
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
        return (
          (text.getBoundingClientRect().left - trackX) /
          Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
        );
      });
      expect(gap).toBeGreaterThan(1);
      expect(gap).toBeLessThan(1.5);
      gaps.push(gap);
    }
    expect(Math.abs(gaps[0]! - gaps[1]!)).toBeLessThan(0.05);
    const indent = await contents.evaluate((element) => {
      const links = element.querySelectorAll<HTMLElement>(
        ".contents-navigator__link-text",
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
          .querySelector<SVGPathElement>(".contents-navigator__marker")!;
        return (
          getComputedStyle(element).color === getComputedStyle(marker).stroke
        );
      });
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      await page.mouse.move(0, 0);
      await first.hover();
      await expect(first).toHaveCSS("text-decoration-line", "none");
      await expect(first).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect.poll(matchesHighlight).toBe(true);
      await first.focus();
      await page.mouse.move(0, 0);
      await expect(first).toHaveCSS("outline-style", "solid");
      await expect(first).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect.poll(matchesHighlight).toBe(true);
      await page.emulateMedia({ forcedColors: "active" });
      await expect(first).toHaveCSS("outline-style", "solid");
      await page.emulateMedia({ forcedColors: "none" });
      await first.blur();
    }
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
        .querySelector<SVGPathElement>(".contents-navigator__marker")!;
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
      return {
        background: style.backgroundColor,
        outline: style.outlineStyle,
      };
    });
  const contrast = () =>
    link.evaluate((element) => {
      const style = getComputedStyle(element);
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
      const background = luminance(style.backgroundColor);
      return (
        (Math.max(foreground, background) + 0.05) /
        (Math.min(foreground, background) + 0.05)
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
  await expect(contents).toHaveClass(/contents-navigator--adaptive/);
  const link = contents.getByRole("link", {
    name: "Heading 5 Heading 5 Heading 5 Heading 5",
    exact: true,
  });
  const text = link.locator(".contents-navigator__link-text");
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
            ".contents-navigator__link:focus",
          );
          const marker = root.querySelector<SVGPathElement>(
            ".contents-navigator__marker",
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

test("Contents identifies the current heading while scrolling", async ({
  page,
}) => {
  await page.goto("/css-general-rules-of-thumb/");
  const contents = page.getByRole("navigation", { name: "Contents" });
  await expect(contents).toHaveClass(/contents-navigator--adaptive/);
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
