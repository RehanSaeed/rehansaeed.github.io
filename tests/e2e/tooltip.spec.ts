import { expect, test } from "./fixtures";

for (const missing of ["anchor positioning", "popovers"] as const) {
  test(`Native titles replace custom tooltips without ${missing}`, async ({
    page,
  }) => {
    await page.addInitScript((feature) => {
      if (feature === "popovers") {
        Object.defineProperty(HTMLElement.prototype, "showPopover", {
          configurable: true,
          value: undefined,
        });
        return;
      }
      const supports = CSS.supports.bind(CSS);
      Object.defineProperty(CSS, "supports", {
        configurable: true,
        value: (property: string, value?: string) =>
          property === "position-area"
            ? false
            : value === undefined
              ? supports(property)
              : supports(property, value),
      });
    }, missing);
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    const search = page.getByRole("button", {
      name: "Open search",
      exact: true,
    });
    const theme = page.getByRole("button", { name: "Toggle dark/light" });
    await expect(search).toBeEnabled();
    await expect(search).toHaveAttribute("title", "Search");
    await search.hover();
    await search.focus();
    await expect(page.getByRole("tooltip")).toHaveCount(0);
    await expect(search).not.toHaveAttribute("aria-describedby");
    await expect(theme).toHaveAttribute("title", "Enable dark theme");
    await theme.click();
    await expect(theme).toHaveAttribute("title", "Enable light theme");
    await search.click();
    const dialog = page.getByRole("dialog", { name: "Search", exact: true });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
}

test("CSS anchored tooltips align their arrows with their triggers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const search = page.getByRole("button", { name: "Open search", exact: true });
  await expect(search).toBeEnabled();
  await search.evaluate((element) => {
    element.style.position = "fixed";
    element.style.left = "200px";
    element.style.top = "300px";
  });
  await search.focus();
  const tooltip = page.getByRole("tooltip", { name: "Search", exact: true });
  await expect(tooltip).toBeVisible();
  await expect(search).toHaveAccessibleDescription("Search");
  await expect(tooltip).toHaveAttribute("data-placement", "left");
  const anchorBounds = await search.boundingBox();
  const tooltipBounds = await tooltip.boundingBox();
  const arrowBounds = await tooltip.locator(".tooltip__arrow").boundingBox();
  expect(
    Math.abs(
      arrowBounds!.y +
        arrowBounds!.height / 2 -
        (anchorBounds!.y + anchorBounds!.height / 2),
    ),
  ).toBeLessThan(2);
  expect(
    Math.abs(
      arrowBounds!.x +
        arrowBounds!.width / 2 -
        (tooltipBounds!.x + tooltipBounds!.width),
    ),
  ).toBeLessThan(4);
  await search.evaluate((element) => {
    element.style.scale = "2";
  });
  await expect
    .poll(async () => {
      const target = await search.boundingBox();
      const bounds = await tooltip.boundingBox();
      return !!target && !!bounds && target.x - (bounds.x + bounds.width) >= 11;
    })
    .toBe(true);
  await search.evaluate((element) => {
    element.style.scale = "";
    element.style.top = "-8px";
  });
  await expect
    .poll(async () => {
      const bounds = await tooltip.boundingBox();
      return !!bounds && bounds.y >= 8;
    })
    .toBe(true);
  await page.keyboard.press("Escape");
  await expect(tooltip).toBeHidden();
  await expect(search).not.toHaveAttribute("aria-describedby");
});

test("CSS anchored dialog tooltips remain in the top layer", async ({
  page,
}) => {
  await page.goto("/");
  const search = page.getByRole("button", { name: "Open search", exact: true });
  await expect(search).toBeEnabled();
  await search.click();
  const dialog = page.getByRole("dialog", { name: "Search", exact: true });
  const close = dialog.getByRole("button", { name: "Close Search" });
  await close.evaluate((element) => {
    element.parentElement!.style.overflow = "hidden";
  });
  await close.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  const tooltip = page.getByRole("tooltip", { name: "Close Search" });
  await expect(tooltip).toBeVisible();
  await expect(close).toHaveAccessibleDescription("Close Search");
  expect(
    await tooltip.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return (
        element.matches(":popover-open") &&
        element.contains(
          document.elementFromPoint(
            bounds.x + bounds.width / 2,
            bounds.y + bounds.height / 2,
          ),
        )
      );
    }),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(tooltip).toBeHidden();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(tooltip).toBeVisible();
  await close.evaluate((element) => {
    element.style.transform = "translateY(100px)";
  });
  await expect(tooltip).toBeHidden();
  await expect(close).not.toHaveAttribute("aria-describedby");
  await expect(dialog).toBeVisible();
});

test("CSS anchored tooltips remain attached to their own triggers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/");
  const search = page.getByRole("button", { name: "Open search", exact: true });
  const theme = page.getByRole("button", { name: "Toggle dark/light" });
  await expect(search).toBeEnabled();
  await expect(theme).toBeEnabled();
  for (const [trigger, top] of [
    [search, "200px"],
    [theme, "500px"],
  ] as const) {
    await trigger.evaluate((element, position) => {
      element.style.position = "fixed";
      element.style.left = "400px";
      element.style.top = position;
      element.style.zIndex = "1";
    }, top);
  }
  await search.focus();
  const searchTooltip = page.getByRole("tooltip", {
    name: "Search",
    exact: true,
  });
  await expect(searchTooltip).toBeVisible();
  await theme.hover();
  const themeTooltip = page.getByRole("tooltip", {
    name: /Enable (?:light|dark) theme/,
  });
  await expect(themeTooltip).toBeVisible();
  for (const [trigger, tooltip] of [
    [search, searchTooltip],
    [theme, themeTooltip],
  ] as const) {
    const target = await trigger.boundingBox();
    const bubble = await tooltip.boundingBox();
    expect(bubble!.x + bubble!.width).toBeLessThan(target!.x);
    expect(
      Math.abs(
        bubble!.y + bubble!.height / 2 - (target!.y + target!.height / 2),
      ),
    ).toBeLessThan(2);
  }
});

test("CSS anchored tooltips remain visible at increased scale in forced colours", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 450 });
  await page.emulateMedia({ colorScheme: "dark", forcedColors: "active" });
  await page.goto("/");
  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
  });
  const search = page.getByRole("button", { name: "Open search", exact: true });
  await expect(search).toBeEnabled();
  await search.focus();
  const tooltip = page.getByRole("tooltip", { name: "Search", exact: true });
  await expect(tooltip).toBeVisible();
  await expect(search).toHaveAccessibleDescription("Search");
  const presentation = await tooltip.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      left: bounds.left,
      top: bounds.top,
      right: bounds.right,
      bottom: bounds.bottom,
      border: style.borderTopColor,
      background: style.backgroundColor,
    };
  });
  expect(presentation.left).toBeGreaterThanOrEqual(0);
  expect(presentation.top).toBeGreaterThanOrEqual(0);
  expect(presentation.right).toBeLessThanOrEqual(640);
  expect(presentation.bottom).toBeLessThanOrEqual(450);
  expect(presentation.border).not.toBe(presentation.background);
  await page.keyboard.press("Escape");
  await expect(tooltip).toBeHidden();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`Tooltips use the page background and accent border in ${colorScheme}`, async ({
    page,
  }) => {
    await page.clock.install();
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    const search = page.getByRole("button", {
      name: "Open search",
      exact: true,
    });
    await expect(search).toBeEnabled();
    await search.hover();
    const tooltip = page.getByRole("tooltip", { name: "Search", exact: true });
    await expect(tooltip).toBeVisible();
    await expect(search).toHaveAccessibleDescription("Search");
    await expect(search).not.toHaveAttribute("title");
    const colours = await tooltip.evaluate((element) => {
      const style = getComputedStyle(element);
      const probe = document.createElement("span");
      probe.style.color = "var(--global-accent-color)";
      document.body.append(probe);
      const accent = getComputedStyle(probe).color;
      probe.remove();
      const arrow = getComputedStyle(element.querySelector(".tooltip__arrow")!);
      return {
        background: style.backgroundColor,
        pageBackground: getComputedStyle(document.body).backgroundColor,
        border: style.borderTopColor,
        accent,
        arrowBackground: arrow.backgroundColor,
        arrowBorder: arrow.borderBottomColor,
        arrowTransform: arrow.transform,
        topLayer: element.matches(":popover-open"),
      };
    });
    expect(colours.topLayer).toBe(true);
    expect(colours.arrowTransform).not.toBe("none");
    expect(colours.background).toBe(colours.pageBackground);
    expect(colours.border).toBe(colours.accent);
    expect(colours.arrowBackground).toBe(colours.background);
    expect(colours.arrowBorder).toBe(colours.border);
    await tooltip.hover();
    await expect(tooltip).toBeVisible();
    // Hovering the tooltip must keep it open beyond the delayed close deadline.
    await page.clock.fastForward(1000);
    await expect(tooltip).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tooltip).toBeHidden();
    await page.mouse.move(0, 0);
    await search.evaluate((element) => {
      element.focus();
      element.dispatchEvent(
        new PointerEvent("pointerleave", { pointerType: "mouse" }),
      );
    });
    await expect(tooltip).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tooltip).toBeHidden();
    await expect(search).toBeFocused();
    await expect(search).not.toHaveAttribute("aria-describedby");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("tooltip")).toHaveText(
      colorScheme === "dark" ? "Enable light theme" : "Enable dark theme",
    );
    await page.keyboard.press("Enter");
    await expect(page.getByRole("tooltip")).toHaveCount(0);
    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      colorScheme === "dark" ? "light" : "dark",
    );
  });
}

test("Leaving a trigger cancels its pending tooltip before it can open", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  const search = page.getByRole("button", { name: "Open search", exact: true });
  await expect(search).toBeEnabled();
  await search.dispatchEvent("pointerenter", { pointerType: "mouse" });
  await search.dispatchEvent("pointerleave", { pointerType: "mouse" });
  await page.clock.fastForward(1000);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await search.dispatchEvent("pointerenter", { pointerType: "mouse" });
  await page.clock.fastForward(1000);
  await expect(
    page.getByRole("tooltip", { name: "Search", exact: true }),
  ).toBeVisible();
});

test("Tooltips flip, clamp, track resizing and stay above dialogs", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const search = page.getByRole("button", { name: "Open search", exact: true });
  await expect(search).toBeEnabled();
  await search.evaluate((element) => {
    element.style.position = "fixed";
    element.style.left = "4px";
    element.style.top = "4px";
  });
  await search.focus();
  const tooltip = page.getByRole("tooltip", { name: "Search", exact: true });
  await expect(tooltip).toHaveAttribute("data-placement", "right");
  for (const width of [375, 280]) {
    await page.setViewportSize({ width, height: 812 });
    await expect
      .poll(async () => {
        const bounds = await tooltip.boundingBox();
        return (
          !!bounds &&
          bounds.x >= 8 &&
          bounds.y >= 8 &&
          bounds.x + bounds.width <= width - 8
        );
      })
      .toBe(true);
  }
  await search.click();
  await expect(tooltip).toBeHidden();
  const dialog = page.getByRole("dialog", { name: "Search", exact: true });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Close Search" }).focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  const modalTooltip = page.getByRole("tooltip", { name: "Close Search" });
  await expect(modalTooltip).toBeVisible();
  expect(
    await modalTooltip.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return element.contains(
        document.elementFromPoint(
          bounds.x + bounds.width / 2,
          bounds.y + bounds.height / 2,
        ),
      );
    }),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(modalTooltip).toBeHidden();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("Pointer focus does not pin hover tooltips, while keyboard focus does", async ({
  page,
  browserName,
}) => {
  await page.goto("/");
  const search = page.getByRole("button", { name: "Open search", exact: true });
  const theme = page.getByRole("button", {
    name: "Toggle dark/light",
    exact: true,
  });
  await expect(search).toBeEnabled();
  await theme.click();
  /* eslint-disable playwright/no-conditional-in-test, playwright/no-conditional-expect -- Pointer focus follows each engine's native behaviour. */
  if (browserName !== "webkit") {
    await expect(theme).toBeFocused();
  }
  /* eslint-enable playwright/no-conditional-in-test, playwright/no-conditional-expect */
  await page.mouse.move(0, 0);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await theme.hover();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  /* eslint-disable playwright/no-conditional-in-test, playwright/no-conditional-expect -- WebKit does not focus buttons on pointer activation. */
  if (browserName !== "webkit") {
    await expect(theme).toBeFocused();
  } else {
    await theme.focus();
  }
  /* eslint-enable playwright/no-conditional-in-test, playwright/no-conditional-expect */

  await page.keyboard.press("Shift+Tab");
  await expect(search).toBeFocused();
  const tooltip = page.getByRole("tooltip", { name: "Search", exact: true });
  await expect(tooltip).toBeVisible();
  await search.hover();
  await page.mouse.move(0, 0);
  await expect(tooltip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tooltip).toBeHidden();
  await expect(search).toBeFocused();

  await theme.hover();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await page.mouse.down();
  await page.mouse.move(0, 0);
  await page.mouse.up();
  /* eslint-disable playwright/no-conditional-in-test, playwright/no-conditional-expect -- Pointer focus follows each engine's native behaviour. */
  if (browserName !== "webkit") {
    await expect(theme).toBeFocused();
  }
  /* eslint-enable playwright/no-conditional-in-test, playwright/no-conditional-expect */
  await expect(page.getByRole("tooltip")).toHaveCount(0);
});

test("Tooltip triggers retain native layout and touch activation", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/portfolio/");
  await expect(
    page.getByRole("button", { name: "Open search", exact: true }),
  ).toBeEnabled();
  const badge = page.locator(".portfolio-card__nuget").first();
  await badge.focus();
  const tooltip = page.getByRole("tooltip");
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText("total NuGet downloads at last build");
  await expect(tooltip).toHaveAttribute("data-placement", "top");
  expect(
    await badge.evaluate((element) =>
      element.parentElement?.classList.contains("portfolio-card__nuget-badges"),
    ),
  ).toBe(true);
  await badge.evaluate((element) => {
    const card = element.closest<HTMLElement>(".card")!;
    card.style.transition = "none";
    card.style.willChange = "auto";
    card.style.translate = "none";
    element.style.position = "fixed";
    element.style.top = "4px";
    element.style.left = "4px";
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event("resize"));
  });
  await expect(tooltip).toHaveAttribute("data-placement", "bottom");
  await page.setViewportSize({ width: 280, height: 812 });
  await expect
    .poll(async () => {
      const bounds = await tooltip.boundingBox();
      return !!bounds && bounds.x >= 8 && bounds.x + bounds.width <= 272;
    })
    .toBe(true);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const search = page.getByRole("button", { name: "Open search", exact: true });
  await expect(search).toBeEnabled();
  await search.dispatchEvent("pointerenter", { pointerType: "touch" });
  // A touch pointer must not open a tooltip after the hover delay has elapsed.
  await page.clock.fastForward(1000);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await search.click();
  await expect(
    page.getByRole("dialog", { name: "Search", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("tooltip")).toHaveCount(0);
});

test("Tooltips try a perpendicular side and dismiss when their trigger is clipped", async ({
  page,
}) => {
  await page.setViewportSize({ width: 140, height: 812 });
  await page.goto("/");
  const search = page.getByRole("button", { name: "Open search", exact: true });
  await expect(search).toBeEnabled();
  await search.evaluate((element) => {
    element.style.position = "fixed";
    element.style.left = "50px";
    element.style.top = "300px";
  });
  await search.focus();
  const tooltip = page.getByRole("tooltip", { name: "Search", exact: true });
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toHaveAttribute("data-placement", "top");
  const target = await search.boundingBox();
  const bounds = await tooltip.boundingBox();
  expect(bounds!.y + bounds!.height).toBeLessThan(target!.y);
  expect(bounds!.x).toBeGreaterThanOrEqual(8);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(132);
  await search.evaluate((element) => {
    element.style.transform = "translateY(50px)";
  });
  await expect
    .poll(async () => {
      const currentTarget = await search.boundingBox();
      const currentTooltip = await tooltip.boundingBox();
      return Math.abs(
        currentTarget!.y - currentTooltip!.y - currentTooltip!.height - 12,
      );
    })
    .toBeLessThanOrEqual(1);
  await search.evaluate((element) => {
    element.style.top = "-100px";
  });
  await expect(tooltip).toBeHidden();
  await expect(search).not.toHaveAttribute("aria-describedby");
});

for (const { name, selector, text, count } of [
  {
    name: "YouTube",
    selector: ".about__youtube-images a",
    text: "View my YouTube channel",
    count: 2,
  },
  {
    name: "GitHub followers",
    selector: ".github-badges li:nth-child(1) a",
    text: "View my GitHub followers",
    count: 1,
  },
  {
    name: "GitHub sponsorship",
    selector: ".github-badges li:nth-child(3) a",
    text: "Sponsor me on GitHub",
    count: 1,
  },
  {
    name: "GitHub watchers",
    selector: ".github-badges li:nth-child(2) a",
    text: "Watch subscriptions across my public personal repositories, including forks and archives. Counted per repository, not per person. Updated on each site build.",
    count: 1,
  },
  {
    name: "GitHub statistics",
    selector: ".about__github-statistics a",
    text: "View my GitHub profile",
    count: 1,
  },
  {
    name: "Credly credentials",
    selector: ".about_awards-images a[href*='credly']",
    text: "View my credentials on Credly",
    count: 10,
  },
  {
    name: "Open UK honour",
    selector: ".about_awards-images a[href='/open-uk-honouree/']",
    text: "Read about my Open UK honour",
    count: 1,
  },
  {
    name: "Stack Overflow",
    selector: "a:has(.about__stack-overflow-image)",
    text: "View my Stack Overflow profile",
    count: 1,
  },
  {
    name: "Microsoft MVP",
    selector: ".about__mvp-images a",
    text: "View the Microsoft MVP programme",
    count: 1,
  },
]) {
  test(`About image links describe their destinations without changing their layout: ${name}`, async ({
    page,
  }) => {
    await page.goto("/about/");
    await expect(
      page.getByRole("button", { name: "Open search" }),
    ).toBeEnabled();
    const links = page.locator(selector);
    await expect(links).toHaveCount(count);
    for (const link of await links.all()) {
      await link.scrollIntoViewIfNeeded();
      await link.focus();
      await expect(link).toHaveAccessibleDescription(text);
      await expect(
        page.getByRole("tooltip", { name: text, exact: true }),
      ).toBeVisible();
      await expect(link).not.toHaveAttribute("title");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("tooltip")).toHaveCount(0);
    }
  });
}

test("GitHub badges describe stargazer and fork lists rather than actions", async ({
  page,
}) => {
  await page.goto("/portfolio/");
  await expect(page.getByRole("button", { name: "Open search" })).toBeEnabled();
  const card = page
    .locator(".portfolio-card:has(.portfolio-card__github)")
    .first();
  const project = await card.locator(".portfolio-card__title").innerText();
  for (const [selector, destination] of [
    [".portfolio-card__stars", "stargazers"],
    [".portfolio-card__forks", "forks"],
  ]) {
    const link = card.locator(`a:has(${selector})`);
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeInViewport();
    await link.focus();
    await expect(link).toHaveAttribute("href", new RegExp(`/${destination}$`));
    await expect(link).toHaveAccessibleDescription(
      `View ${project} ${destination} on GitHub`,
    );
    await expect(page.getByRole("tooltip")).toHaveText(
      `View ${project} ${destination} on GitHub`,
    );
    await page.keyboard.press("Escape");
  }
});

test("A keyboard-focused offscreen badge shows its tooltip after scrolling into view", async ({
  page,
}) => {
  await page.goto("/portfolio/");
  await page.waitForFunction(() => {
    const root = document.querySelector<
      HTMLElement & {
        __vue_app__?: {
          config: { globalProperties: { $nuxt: { isHydrating: boolean } } };
        };
      }
    >("#__nuxt");
    const app = root?.__vue_app__?.config.globalProperties.$nuxt;
    return app && !app.isHydrating;
  });
  const card = page
    .locator(".portfolio-card:has(.portfolio-card__github)")
    .first();
  const project = await card.locator(".portfolio-card__title").innerText();
  const link = card.locator("a:has(.portfolio-card__stars)");
  await expect(link).not.toBeInViewport();
  await link.focus();
  await expect(link).toBeInViewport();
  await expect(link).toHaveAccessibleDescription(
    `View ${project} stargazers on GitHub`,
  );
  await expect(page.getByRole("tooltip")).toBeVisible();
});

test("Article section links prerender as accessible links and navigate without copying", async ({
  page,
  request,
}) => {
  const path = "/on-the-etiquette-of-pull-request-comments/";
  const response = await request.get(path);
  expect(response.ok()).toBe(true);
  expect(await response.text()).toMatch(
    /<a[^>]+class="anchor-link"[^>]+href="#being-short"[^>]+aria-label="Link to this section"/,
  );
  await page.goto(path);
  await expect(page.getByRole("button", { name: "Open search" })).toBeEnabled();
  const link = page.locator("a.anchor-link[href='#being-short']");
  await expect(link).toHaveAccessibleName("Link to this section");
  await expect(link).not.toHaveAttribute("aria-hidden");
  await expect(link.locator("svg")).toHaveAttribute("aria-hidden", "true");
  await link.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect(link).toHaveCSS("opacity", "0");
  const iconSize = await link.evaluate((element) => {
    const probe = document.createElement("span");
    probe.style.display = "block";
    probe.style.position = "absolute";
    probe.style.width = "var(--global-space-fixed-4)";
    element.append(probe);
    const size = getComputedStyle(probe).width;
    probe.remove();
    return size;
  });
  await expect(link).toHaveCSS("width", iconSize);
  await expect(link).toHaveCSS("height", iconSize);
  await expect(link.locator("svg")).toHaveCSS("display", "block");
  await page.locator("#being-short").hover();
  await expect(link).toHaveCSS("opacity", "1");
  await page.mouse.move(0, 0);
  await expect(link).toHaveCSS("opacity", "0");
  await link.focus();
  await expect(link).toHaveCSS("opacity", "1");
  await expect(link).toHaveAccessibleDescription("Link to this section");
  await expect(
    page.getByRole("tooltip", { name: "Link to this section" }),
  ).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#being-short$/);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
});
