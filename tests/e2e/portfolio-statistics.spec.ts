import { load } from "cheerio";
import { test as unitTest } from "@playwright/test";
import { portfolioStatistics } from "../../modules/blog-content/statistics";
import type { IContentEntry } from "../../modules/blog-content/scan";
import { expect, test } from "./fixtures";

const entry = (
  repository: string,
  overrides: Partial<IContentEntry["data"]> = {},
): IContentEntry => ({
  collection: "portfolio",
  path: `portfolio/${repository}/index.md`,
  data: {
    title: repository,
    permalink: `https://github.com/${repository}`,
    heroImage: "/images/hero/Code-1600x900.jpg",
    published: true,
    ...overrides,
  },
});

unitTest(
  "Portfolio totals deduplicate repositories and packages case-insensitively",
  () => {
    const first = entry("owner/first");
    const second = entry("owner/second", { kind: "open-source" });
    const duplicate = entry("OWNER/FIRST");
    const entries = [first, second, duplicate];
    const popularity = Object.fromEntries(
      entries.map(({ data }) => [
        data.permalink,
        {
          repository: new URL(data.permalink).pathname.slice(1),
          stars: data.title.toLowerCase().endsWith("first") ? 50 : 25,
        },
      ]),
    );
    const downloads = {
      [first.data.permalink]: {
        nugetPackages: [{ id: "Example.Shared", downloads: 100 }],
      },
      [second.data.permalink]: {
        nugetPackages: [
          { id: "example.shared", downloads: 100 },
          { id: "Example.Second", downloads: 200 },
        ],
      },
      [duplicate.data.permalink]: {
        nugetPackages: [{ id: "EXAMPLE.SHARED", downloads: 100 }],
      },
    };
    expect(portfolioStatistics(entries, popularity, downloads)).toEqual({
      stars: 75,
      downloads: 300,
      repositories: 2,
      packages: 2,
    });
  },
);

unitTest(
  "Portfolio totals exclude drafts, Microsoft work and blog posts",
  () => {
    const post = entry("owner/post");
    post.collection = "posts";
    expect(
      portfolioStatistics(
        [
          entry("owner/draft", { published: false }),
          entry("owner/microsoft", { kind: "microsoft" }),
          post,
        ],
        {},
        {},
      ),
    ).toEqual({ stars: 0, downloads: 0, repositories: 0, packages: 0 });
  },
);

unitTest(
  "Portfolio totals require complete data but accept genuine zero counts",
  () => {
    const project = entry("owner/first");
    const popularity = {
      [project.data.permalink]: { repository: "owner/first", stars: 0 },
    };
    expect(() => portfolioStatistics([project], {}, {})).toThrow(
      "Missing portfolio statistics:",
    );
    expect(() => portfolioStatistics([project], popularity, {})).toThrow(
      "Missing portfolio statistics:",
    );
    expect(
      portfolioStatistics([project], popularity, {
        [project.data.permalink]: { nugetPackages: [] },
      }),
    ).toEqual({ stars: 0, downloads: 0, repositories: 1, packages: 0 });
  },
);

test("Portfolio totals match the listed projects and About shares the star total", async ({
  request,
}) => {
  const portfolio = await request.get("/portfolio/");
  expect(portfolio.ok()).toBe(true);
  const $ = load(await portfolio.text());
  const repositories = new Map<string, number>();
  const packages = new Map<string, number>();
  $(".portfolio__open-source .portfolio-card").each((_, card) => {
    const repository = $(card)
      .find(".portfolio-card__title a")
      .attr("href")!
      .toLowerCase();
    const stars = Number(
      $(card)
        .find(".portfolio-card__stars")
        .attr("alt")!
        .match(/: (\d+) GitHub stars at last build$/)![1],
    );
    repositories.set(repository, stars);
    $(card)
      .find(".portfolio-card__nuget")
      .each((_, link) => {
        packages.set(
          $(link).attr("href")!.toLowerCase(),
          Number($(link).attr("data-downloads")),
        );
      });
  });
  expect(repositories.size).toBeGreaterThan(0);
  expect(packages.size).toBeGreaterThan(0);
  const downloads = [...packages.values()].reduce(
    (sum, count) => sum + count,
    0,
  );
  const stars = [...repositories.values()].reduce(
    (sum, count) => sum + count,
    0,
  );
  const totals = $(".portfolio__open-source > .portfolio-statistics");
  expect(totals).toHaveLength(1);
  expect(totals.attr("data-downloads")).toBeUndefined();
  expect(totals.attr("data-stars")).toBeUndefined();
  const tickers = totals.find(".number-ticker");
  expect(tickers).toHaveLength(2);
  expect(
    tickers
      .find(".number-ticker__label")
      .map((_, label) => $(label).text())
      .get(),
  ).toEqual(["Package Downloads", "GitHub Stars"]);
  expect(tickers.last().find(".number-ticker__accessible").text()).toBe(
    stars.toLocaleString("en-GB"),
  );
  expect(totals.children("p")).toHaveLength(0);
  expect(totals.find("button")).toHaveLength(2);
  expect(tickers.first().find(".number-ticker__accessible").text()).toBe(
    downloads.toLocaleString("en-GB"),
  );
  tickers.each((_, ticker) => {
    expect($(ticker).find(".number-ticker__digits").text()).toBe(
      $(ticker).find(".number-ticker__accessible").text(),
    );
    expect(ticker.tagName).toBe("dl");
    expect($(ticker).children("dt, dd")).toHaveLength(2);
    expect($(ticker).find(".number-ticker__value").attr("aria-live")).toBe(
      "off",
    );
  });
  const about = await request.get("/about/");
  expect(about.ok()).toBe(true);
  const aboutHtml = load(await about.text());
  expect(
    aboutHtml(".about__statistics").attr("data-downloads"),
  ).toBeUndefined();
  expect(aboutHtml(".about__statistics").attr("data-stars")).toBeUndefined();
  const aboutTickers = aboutHtml(".about__statistics .number-ticker");
  expect(aboutTickers).toHaveLength(2);
  expect(aboutTickers.first().find(".number-ticker__label").text()).toBe(
    "Package Downloads",
  );
  expect(aboutTickers.first().find(".number-ticker__accessible").text()).toBe(
    downloads.toLocaleString("en-GB"),
  );
  const aboutStars = aboutTickers.eq(1);
  expect(aboutStars.find(".number-ticker__label").text()).toBe("GitHub Stars");
  expect(aboutStars.find(".number-ticker__accessible").text()).toBe(
    stars.toLocaleString("en-GB"),
  );
  expect(aboutHtml('img[src*="shields.io/github/stars/"]')).toHaveLength(0);
  const watchersBadge = aboutHtml(
    '.github-badges img[alt^="GitHub watch subscriptions"]',
  );
  const watchers = watchersBadge.attr("alt")!.match(/: (\d+)$/)![1];
  expect(watchersBadge.attr("src")).toBe(
    `https://img.shields.io/badge/Watchers-${watchers}-blue?logo=github&style=social`,
  );
  const badgeSources = [
    "https://img.shields.io/github/followers/RehanSaeed?style=social",
    watchersBadge.attr("src"),
    "https://img.shields.io/github/sponsors/RehanSaeed?logo=github&style=social",
  ];
  for (const html of [$, aboutHtml]) {
    expect(html('ul.github-badges[aria-label="GitHub links"]')).toHaveLength(1);
    expect(html(".github-badges > li.github-badges__item")).toHaveLength(3);
    expect(html(".github-badges__item > a.github-badge")).toHaveLength(3);
    expect(html(".github-badge > img.github-badge__image")).toHaveLength(3);
    expect(
      html(".github-badge__image")
        .map(
          (_, image) =>
            `${html(image).attr("width")}x${html(image).attr("height")}`,
        )
        .get(),
    ).toEqual(["168x30", "165x30", "147x30"]);
    expect(
      html(".github-badges img")
        .map((_, img) => html(img).attr("src"))
        .get(),
    ).toEqual(badgeSources);
    expect(
      html(".github-badges a")
        .map((_, link) => html(link).attr("href"))
        .get(),
    ).toEqual([
      "https://github.com/RehanSaeed?tab=followers",
      "https://github.com/RehanSaeed",
      "https://github.com/sponsors/RehanSaeed",
    ]);
  }
});

for (const width of [320, 375, 1280]) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`Shared statistics render and navigate at ${width}px in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme });
      await page.clock.install();
      await page.goto("/about/", { waitUntil: "domcontentloaded" });
      const aboutTickers = page.locator(".about__statistics .number-ticker");
      await expect(aboutTickers).toHaveCount(2);
      await expect(aboutTickers.getByRole("term")).toHaveText([
        "Package Downloads",
        "GitHub Stars",
      ]);
      const aboutStars = aboutTickers.nth(1);
      await expect(aboutStars).toBeVisible();
      await expect(aboutStars.getByRole("term")).toHaveText("GitHub Stars");
      const snapshots = await aboutTickers
        .locator(".number-ticker__accessible")
        .allTextContents();
      await expect(
        page.locator('img[src*="shields.io/github/stars/"]'),
      ).toHaveCount(0);
      await expect(
        page.getByRole("img", { name: "GitHub sponsors", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("img", { name: "GitHub follower count", exact: true }),
      ).toBeVisible();
      expect(
        await aboutStars.evaluate((ticker) => {
          const bounds = ticker.getBoundingClientRect();
          const badges = document
            .querySelector(".github-badges")!
            .getBoundingClientRect();
          return {
            border: getComputedStyle(ticker).borderTopWidth,
            aboveBadges: bounds.bottom <= badges.top,
            fits: bounds.left >= 0 && bounds.right <= window.innerWidth,
          };
        }),
      ).toEqual({ border: "0px", aboveBadges: true, fits: true });
      expect(
        await aboutTickers.evaluateAll((tickers) => {
          const [downloads, stars] = tickers.map((ticker) =>
            ticker.getBoundingClientRect(),
          );
          return {
            sideBySide:
              downloads!.top === stars!.top && downloads!.right <= stars!.left,
            borderless: tickers.every(
              (ticker) => getComputedStyle(ticker).borderTopWidth === "0px",
            ),
            fits: tickers.every((ticker) => {
              const bounds = ticker.getBoundingClientRect();
              const digits = ticker.querySelector(".number-ticker__digits")!;
              return (
                bounds.left >= 0 &&
                bounds.right <= window.innerWidth &&
                digits.scrollWidth <= digits.clientWidth
              );
            }),
          };
        }),
      ).toEqual({
        sideBySide: true,
        borderless: true,
        fits: true,
      });
      const watchersBadge = page.getByRole("img", {
        name: /^GitHub watch subscriptions/,
      });
      await expect(watchersBadge).toBeVisible();
      const watchers = (await watchersBadge.getAttribute("alt"))!.match(
        /: (\d+)$/,
      )![1];
      await expect(watchersBadge).toHaveAttribute(
        "src",
        `https://img.shields.io/badge/Watchers-${watchers}-blue?logo=github&style=social`,
      );
      await expect(watchersBadge.locator("..")).toHaveAttribute(
        "href",
        "https://github.com/RehanSaeed",
      );
      expect(
        await watchersBadge.evaluate((image) => {
          const bounds = image.getBoundingClientRect();
          return {
            height: bounds.height,
            fits: bounds.left >= 0 && bounds.right <= window.innerWidth,
          };
        }),
      ).toEqual({ height: 30, fits: true });
      const badgeSources = await page
        .locator(".github-badges img")
        .evaluateAll((images) =>
          images.map((image) => image.getAttribute("src")),
        );
      expect(badgeSources).toHaveLength(3);
      expect(
        await page.locator(".github-badges img").evaluateAll((images) =>
          images.every((image) => {
            const bounds = image.getBoundingClientRect();
            return (
              bounds.height === 30 &&
              bounds.left >= 0 &&
              bounds.right <= innerWidth
            );
          }),
        ),
      ).toBe(true);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      await page
        .locator(".about__description")
        .getByRole("link", { name: "portfolio", exact: true })
        .click();
      await expect(page).toHaveURL(/\/portfolio\/$/);
      const totals = page.locator(".portfolio-statistics");
      await expect(totals).toBeVisible();
      await expect(totals.locator(".number-ticker__accessible")).toHaveText(
        snapshots,
      );
      await expect(totals.locator(".number-ticker__label")).toHaveText([
        "Package Downloads",
        "GitHub Stars",
      ]);
      await expect(totals.locator(".github-badges img")).toHaveCount(3);
      expect(
        await totals
          .locator(".github-badges img")
          .evaluateAll((images) =>
            images.map((image) => image.getAttribute("src")),
          ),
      ).toEqual(badgeSources);
      expect(
        await totals.locator(".github-badges").evaluate((badges) => {
          const bounds = badges.getBoundingClientRect();
          const tickers = document
            .querySelector(".portfolio-statistics__totals")!
            .getBoundingClientRect();
          return (
            bounds.top >= tickers.bottom &&
            [...badges.querySelectorAll("img")].every((image) => {
              const imageBounds = image.getBoundingClientRect();
              return (
                imageBounds.height === 30 &&
                imageBounds.left >= 0 &&
                imageBounds.right <= innerWidth
              );
            })
          );
        }),
      ).toBe(true);
      const cards = totals.locator(".number-ticker");
      const [first, second] = await cards.evaluateAll((elements) =>
        elements.map((element) => {
          const { x, y } = element.getBoundingClientRect();
          return { x, y };
        }),
      );
      expect(second!.y).toBe(first!.y);
      expect(second!.x).toBeGreaterThan(first!.x);
      for (const ticker of await cards.all()) {
        expect(
          await ticker
            .locator(".number-ticker__label")
            .evaluate((heading) => getComputedStyle(heading).fontFamily),
        ).toContain("Audiowide");
        const labelSize = await ticker
          .locator(".number-ticker__label")
          .evaluate((heading) =>
            Number.parseFloat(getComputedStyle(heading).fontSize),
          );
        const valueSize = await ticker
          .locator(".number-ticker__value")
          .evaluate((value) =>
            Number.parseFloat(getComputedStyle(value).fontSize),
          );
        const minimumSize = await ticker.evaluate(
          () =>
            Number.parseFloat(
              getComputedStyle(document.documentElement).fontSize,
            ) * 0.75,
        );
        expect(labelSize).toBeGreaterThanOrEqual(
          width === 1280 ? 20 : minimumSize,
        );
        expect(valueSize).toBeGreaterThanOrEqual(
          width === 1280 ? 40 : minimumSize,
        );
        const cardBounds = (await ticker.boundingBox())!;
        const cardCentre = cardBounds.x + cardBounds.width / 2;
        for (const selector of [
          ".number-ticker__label",
          ".number-ticker__digits",
        ]) {
          const content = ticker.locator(selector);
          const bounds = (await content.boundingBox())!;
          expect(
            Math.abs(bounds.x + bounds.width / 2 - cardCentre),
          ).toBeLessThan(1);
        }
        const digits = ticker.locator(".number-ticker__digits");
        expect(
          await digits.evaluate(
            (element) => element.scrollWidth <= element.clientWidth,
          ),
        ).toBe(true);
        const before = await digits.evaluate((element) => element.textContent);
        await page.clock.runFor(2100);
        await expect(digits).toHaveText(before);
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      const bounds = await totals.boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
      await expect(
        page.locator(".portfolio__open-source .portfolio-card").first(),
      ).toBeVisible();
      const aligned = await page.evaluate(() => {
        const tickers = document
          .querySelector(".portfolio-statistics__totals")!
          .getBoundingClientRect();
        const project = document
          .querySelector(".portfolio__open-source .portfolio-card")!
          .getBoundingClientRect();
        return {
          left: Math.abs(tickers.left - project.left),
          right: Math.abs(tickers.right - project.right),
        };
      });
      expect(aligned.left).toBeLessThan(1);
      expect(aligned.right).toBeLessThan(1);
    });

    test(`Portfolio section spacing at ${width}px in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/portfolio/", { waitUntil: "domcontentloaded" });
      await expect(
        page.locator(".portfolio__open-source .portfolio-card").first(),
      ).toBeVisible();
      const spacing = await page.evaluate(() => {
        const section = document.querySelector(".portfolio__open-source")!;
        const gap = Number.parseFloat(getComputedStyle(section).rowGap);
        const heading = section.querySelector("h2")!.getBoundingClientRect();
        const microsoft = document
          .querySelector(".portfolio__microsoft")!
          .getBoundingClientRect();
        const badges = section
          .querySelector(".github-badges")!
          .getBoundingClientRect();
        const project = section
          .querySelector(".portfolio-card")!
          .getBoundingClientRect();
        return {
          aboveHeading: heading.top - microsoft.bottom,
          belowBadges: project.top - badges.bottom,
          minimumGap: gap * 2 - 1,
          minimumBadgeGap: gap * 3 - 1,
        };
      });
      expect(spacing.aboveHeading).toBeGreaterThanOrEqual(spacing.minimumGap);
      expect(spacing.belowBadges).toBeGreaterThanOrEqual(
        spacing.minimumBadgeGap,
      );
    });
  }
}

for (const width of [320, 375, 1280]) {
  test(`Grouping separators remain fully visible and on the number baseline at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/portfolio/");
    await expect(page.locator(".number-ticker")).toHaveCount(2);
    await expect(page.locator(".number-ticker__digit").first()).toHaveCSS(
      "display",
      "grid",
    );
    await page.evaluate(() => document.fonts.ready);
    const expectedSeparators = (
      await page.locator(".number-ticker__accessible").allTextContents()
    ).reduce((count, value) => count + (value.match(/,/g)?.length ?? 0), 0);
    expect(expectedSeparators).toBeGreaterThan(0);
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      const separators = await page
        .locator(".number-ticker__cell--separator")
        .evaluateAll((cells) =>
          cells.map((cell) => {
            const digit = cell.querySelector(".number-ticker__digit")!;
            const style = getComputedStyle(digit);
            const canvas = document.createElement("canvas");
            const scale = 4;
            canvas.width =
              Math.ceil(Number.parseFloat(style.fontSize) * 4) * scale;
            canvas.height = canvas.width;
            const context = canvas.getContext("2d");
            if (!context) {
              throw new Error("Missing font measurement context");
            }
            context.scale(scale, scale);
            context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillText(
              digit.textContent,
              canvas.width / scale / 2,
              canvas.height / scale / 2,
            );
            const pixels = context.getImageData(
              0,
              0,
              canvas.width,
              canvas.height,
            ).data;
            let left = canvas.width;
            let right = -1;
            for (let y = 0; y < canvas.height; y++) {
              for (let x = 0; x < canvas.width; x++) {
                if (pixels[(y * canvas.width + x) * 4 + 3]! > 0) {
                  left = Math.min(left, x);
                  right = Math.max(right, x);
                }
              }
            }
            if (right < 0) {
              throw new Error("Separator glyph did not paint");
            }
            const range = document.createRange();
            range.selectNodeContents(digit);
            const text = range.getBoundingClientRect();
            range.selectNodeContents(
              cell.parentElement!.querySelector(
                ".number-ticker__cell:not(.number-ticker__cell--separator) .number-ticker__digit",
              )!,
            );
            const number = range.getBoundingClientRect();
            const bounds = cell.getBoundingClientRect();
            return {
              character: digit.textContent,
              left:
                text.left +
                text.width / 2 +
                (left - canvas.width / 2) / scale -
                bounds.left,
              right:
                bounds.right -
                text.left -
                text.width / 2 -
                (right + 1 - canvas.width / 2) / scale,
              baselineOffset: text.top - number.top,
            };
          }),
        );
      expect(separators).toHaveLength(expectedSeparators);
      for (const separator of separators) {
        expect(separator.character).toBe(",");
        expect(separator.left).toBeGreaterThanOrEqual(-0.5);
        expect(separator.right).toBeGreaterThanOrEqual(-0.5);
        expect(Math.abs(separator.baselineOffset)).toBeLessThan(1);
      }
      expect(
        await page
          .locator(".number-ticker__digits")
          .evaluateAll((elements) =>
            elements.every(
              (element) => element.scrollWidth <= element.clientWidth,
            ),
          ),
      ).toBe(true);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
  });
}

for (const path of ["/about/", "/portfolio/"]) {
  test(`Statistics info tooltips support hover, keyboard and Escape on ${path}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 900 });
    await page.route("https://tiles.openfreemap.org/**", (route) =>
      route.fulfill({ status: 503, body: "Map service unavailable" }),
    );
    await page.goto(path, { waitUntil: "domcontentloaded" });
    const downloads = page.getByRole("button", {
      name: "Package Downloads",
      exact: true,
    });
    const stars = page.getByRole("button", {
      name: "GitHub Stars",
      exact: true,
    });
    await expect(downloads).toBeEnabled();
    // A late map failure moves the trigger out from under a stationary pointer.
    for (const map of await page.locator(".location-map").all()) {
      await map.scrollIntoViewIfNeeded();
      await expect(map.getByRole("status")).toHaveText(
        "The interactive map could not load. Showing a static map of East London.",
      );
    }
    await expect(downloads).toHaveAttribute("aria-expanded", "false");
    await expect(downloads.locator("svg path")).toHaveCount(1);
    await expect(stars.locator("svg path")).toHaveCount(1);
    await expect(downloads.locator("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    for (const button of [downloads, stars]) {
      const bounds = (await button.boundingBox())!;
      expect(bounds.width).toBeGreaterThanOrEqual(24);
      expect(bounds.height).toBeGreaterThanOrEqual(24);
    }
    await downloads.hover();
    const tooltip = page.getByRole("tooltip");
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText("Verified total:");
    await expect(tooltip).toContainText(
      "portfolio package downloads, not unique users",
    );
    await expect(tooltip).toContainText("lifetime averages, not live data");
    await expect(tooltip).toContainText("Updated on each site build.");
    await expect(downloads).toHaveAccessibleDescription(
      await tooltip.innerText(),
    );
    await expect(downloads).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(tooltip).toHaveCount(0);
    await page.mouse.move(0, 0);
    await stars.focus();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText(
      "portfolio stars, including organisation projects",
    );
    await expect(tooltip).toContainText("illustrative, not live data");
    await expect(tooltip).toContainText("Updated on each site build.");
    await expect(stars).toHaveAccessibleDescription(await tooltip.innerText());
    await expect(tooltip).toHaveAttribute("data-positioned", "true");
    expect(
      await tooltip.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        return bounds.left >= 0 && bounds.right <= innerWidth;
      }),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(tooltip).toHaveCount(0);
    await expect(stars).toBeFocused();
    await expect(stars).toHaveCSS("outline-style", "solid");
    await expect(stars).toHaveCSS("outline-width", "2px");
    const badges = page.getByRole("list", { name: "GitHub links" });
    await expect(badges.getByRole("listitem")).toHaveCount(3);
    for (const [name, text] of [
      ["GitHub follower count", "View my GitHub followers"],
      [/^GitHub watch subscriptions/, "Counted per repository, not per person"],
      ["GitHub sponsors", "Sponsor me on GitHub"],
    ] as const) {
      const link = page.getByRole("img", { name, exact: true }).locator("..");
      await page.keyboard.press("Tab");
      await expect(link).toBeFocused();
      await expect(link).toHaveCSS("outline-style", "solid");
      await expect(link).toHaveCSS("outline-width", "2px");
      await expect(tooltip).toBeVisible();
      await expect(tooltip).toContainText(text);
      await expect(link).toHaveAccessibleDescription(await tooltip.innerText());
      await page.keyboard.press("Escape");
      await expect(tooltip).toHaveCount(0);
    }
    await downloads.click();
    await expect(tooltip).toBeVisible();
    await expect(downloads).toHaveAttribute("aria-expanded", "true");
    await downloads.click();
    await expect(tooltip).toHaveCount(0);
    await expect(downloads).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Enter");
    await expect(tooltip).toBeVisible();
    await page.keyboard.press("Space");
    await expect(tooltip).toHaveCount(0);
  });
}

test.describe("Statistics touch controls", () => {
  test.use({ hasTouch: true });
  // eslint-disable-next-line playwright/no-skipped-test -- Firefox cannot create a hasTouch browser context.
  test.skip(
    ({ browserName }) => browserName === "firefox",
    "Playwright does not support touch emulation in Firefox.",
  );
  for (const path of ["/about/", "/portfolio/"]) {
    test(`Statistics info opens and closes on tap on ${path}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 375, height: 900 });
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const info = page.getByRole("button", {
        name: "Package Downloads",
        exact: true,
      });
      await expect(info).toBeEnabled();
      await info.tap();
      const tooltip = page.getByRole("tooltip");
      await expect(tooltip).toContainText("Verified total:");
      await expect(info).toHaveAttribute("aria-expanded", "true");
      await expect(info).toHaveAccessibleDescription(await tooltip.innerText());
      await info.tap();
      await expect(tooltip).toHaveCount(0);
      await expect(info).toHaveAttribute("aria-expanded", "false");
    });
  }
});
