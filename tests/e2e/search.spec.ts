import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const openSearch = (page: Page) =>
  page.getByRole("button", { name: "Open search" }).click();

const highlightedMatches = (page: Page) =>
  page.evaluate(() =>
    Array.from(CSS.highlights.get("search-result-match") ?? [])
      .filter((range): range is Range => range instanceof Range)
      .map((range) => ({
        text: range.toString(),
        isTitle: Boolean(
          range.startContainer.parentElement?.closest(".search-result__title"),
        ),
        isDescription: Boolean(
          range.startContainer.parentElement?.closest(
            ".search-result__description",
          ),
        ),
      })),
  );

const expectFeedbackVerticallyCentered = async (page: Page) => {
  const offset = await page.locator(".search").evaluate((search) => {
    const form = search.querySelector(".search__form")!.getBoundingClientRect();
    const feedback = search
      .querySelector(".search__feedback")!
      .getBoundingClientRect();
    const bottom = search.getBoundingClientRect().bottom;
    const gap = Number.parseFloat(getComputedStyle(search).rowGap);
    return Math.abs(
      (feedback.top + feedback.bottom - form.bottom - gap - bottom) / 2,
    );
  });
  expect(offset).toBeLessThan(1);
};

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test.describe(`Search focus with ${reducedMotion} motion`, () => {
    test.use({ reducedMotion });

    test("Opening and reopening focus the input and keyboard dismissal restores the opener", async ({
      page,
    }) => {
      await page.goto("/");
      const opener = page.getByRole("button", {
        name: "Open search",
        exact: true,
      });
      const input = page.getByRole("searchbox", {
        name: "Search",
        exact: true,
      });
      const dialog = page.getByRole("dialog", {
        name: "Search",
        exact: true,
        includeHidden: true,
      });

      await expect(opener).toBeEnabled();
      await opener.focus();
      await opener.press("Enter");
      await expect(input).toBeFocused();
      await page.keyboard.type("Schema.NET");
      await expect(input).toHaveValue("Schema.NET");
      await expect(
        page.locator(".search-result__link").first(),
      ).toHaveAttribute("href", "https://github.com/RehanSaeed/Schema.NET");

      await dialog
        .getByRole("button", { name: "Close Search", exact: true })
        .press("Enter");
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();

      await opener.press("Enter");
      await expect(input).toBeFocused();
      await expect(input).toHaveValue("Schema.NET");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();

      await opener.press("Enter");
      await expect(input).toBeFocused();
      await expect(input).toHaveValue("Schema.NET");
      await input.clear();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
    });

    test("A search deep link focuses the prefilled input", async ({ page }) => {
      await page.goto("/?search=Schema.NET");
      const input = page.getByRole("searchbox", {
        name: "Search",
        exact: true,
      });

      await expect(input).toBeFocused();
      await expect(input).toHaveValue("Schema.NET");
      await expect(
        page.locator(".search-result__link").first(),
      ).toHaveAttribute("href", "https://github.com/RehanSaeed/Schema.NET");
    });
  });
}

test.describe("Search", () => {
  test("Escape closes search when the close tooltip is hovered but the input is focused", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const opener = page.getByRole("button", {
      name: "Open search",
      exact: true,
    });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: "Search", exact: true });
    const input = dialog.getByRole("searchbox", {
      name: "Search",
      exact: true,
    });
    await input.fill("a");
    const close = dialog.getByRole("button", { name: "Close Search" });
    const tooltip = dialog.getByRole("tooltip", { name: "Close Search" });
    await close.hover();
    await expect(tooltip).toBeVisible();
    await expect(input).toBeFocused();

    await page.keyboard.press("Escape");

    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await opener.press("Enter");
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("a");
  });

  test("Keeps search usable as a narrow viewport resizes", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const opener = page.getByRole("button", {
      name: "Open search",
      exact: true,
    });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: "Search", exact: true });
    const input = page.getByRole("searchbox", { name: "Search", exact: true });
    await input.fill("a");
    let previousHeight = (await dialog.boundingBox())!.height;

    // Include narrow landscape and the CSS viewport of 1280x720 at 200% zoom.
    for (const viewport of [
      { width: 390, height: 600 },
      { width: 844, height: 390 },
      { width: 640, height: 360 },
    ]) {
      await page.setViewportSize(viewport);
      // The native dialog max-block-size can cap the 90% design on short screens.
      await expect
        .poll(async () => {
          const box = await dialog.boundingBox();
          return box?.height ?? Infinity;
        })
        .toBeLessThan(previousHeight);
      const box = (await dialog.boundingBox())!;
      expect(box.height).toBeLessThanOrEqual(viewport.height * 0.9 + 1);
      await expect(dialog).toBeInViewport({ ratio: 1 });
      previousHeight = box.height;
      await expect(input).toBeFocused();
      await expect(input).toHaveValue("a");
      await expectFeedbackVerticallyCentered(page);
      await expect(
        dialog.getByRole("button", { name: "Close Search", exact: true }),
      ).toBeInViewport();
    }

    await input.fill("net");
    const results = page.locator(".search-result__link");
    await expect(results.first()).toBeVisible();
    await results.last().focus();
    await expect(results.last()).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("Searches from two characters and explains short and unmatched queries", async ({
    page,
  }) => {
    await page.goto("/");
    await openSearch(page);
    const input = page.getByRole("searchbox", { name: "Search", exact: true });
    const status = page.locator(".search__feedback [role='status']");

    const idlePrompt = status.getByRole("heading", {
      name: "Search the site",
    });
    await expect(idlePrompt).toBeVisible();
    await expect(
      status.getByText("Enter at least 2 characters to search."),
    ).toBeVisible();
    await input.fill("a");
    await expect(
      status.getByRole("heading", { name: "Keep typing" }),
    ).toBeVisible();
    await expect(status.locator(".search__feedback-icon")).toBeVisible();
    await expect(
      status.getByText("Enter at least 2 characters to search."),
    ).toBeVisible();
    await expectFeedbackVerticallyCentered(page);
    await expect(page.locator(".search-result")).toHaveCount(0);
    await input.clear();
    await expect(idlePrompt).toBeVisible();
    await input.fill("AI");
    await expect(
      page.getByRole("dialog", { name: "Search" }).getByRole("link", {
        name: /AI Gone Rogue/,
      }),
    ).toBeVisible();
    await expect(status).toHaveText("");
    await input.fill("zzzznonexistentsearchterm");
    const heading = status.getByRole("heading", { name: "No results found" });
    await expect(heading).toBeVisible();
    await expect(status.locator(".search__feedback-icon")).toBeVisible();
    await expect(status.getByText("Try a different search.")).toBeVisible();
    const feedbackCenterOffset = await heading.evaluate((message) => {
      const range = document.createRange();
      range.selectNodeContents(message);
      const text = range.getBoundingClientRect();
      const container = message.parentElement!.getBoundingClientRect();
      return Math.abs(
        (text.left + text.right - container.left - container.right) / 2,
      );
    });
    expect(feedbackCenterOffset).toBeLessThan(1);
    await expectFeedbackVerticallyCentered(page);
    await expect(page.locator(".search-result")).toHaveCount(0);
    await input.fill("Schema.NET");
    await expect(page.locator(".search-result__link").first()).toHaveAttribute(
      "href",
      "https://github.com/RehanSaeed/Schema.NET",
    );
    await expect(status).toHaveText("");
  });

  test("Does not show stale results after the query becomes too short", async ({
    page,
  }) => {
    let releaseIndex!: () => void;
    const indexGate = new Promise<void>((resolve) => {
      releaseIndex = resolve;
    });
    await page.route("**/flexsearch.json", async (route) => {
      await indexGate;
      await route.continue();
    });
    await page.goto("/");
    await openSearch(page);
    const input = page.getByRole("searchbox", { name: "Search", exact: true });
    const status = page.locator(".search__feedback [role='status']");
    await input.fill("Schema.NET");
    await expect(
      status.getByRole("heading", { name: "Searching…" }),
    ).toBeVisible();
    await expect(status.locator(".search__feedback-icon")).toBeVisible();
    await expectFeedbackVerticallyCentered(page);
    await input.fill("a");
    await expect(
      status.getByRole("heading", { name: "Keep typing" }),
    ).toBeVisible();
    const response = page.waitForResponse("**/flexsearch.json");
    releaseIndex();
    await response;
    await input.fill("zzzznonexistentsearchterm");
    await expect(
      status.getByRole("heading", { name: "No results found" }),
    ).toBeVisible();
    await expect(page.locator(".search-result")).toHaveCount(0);
  });

  test("Reports index failures and retries the current query", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    let fail = true;
    await page.route("**/flexsearch.json", async (route) => {
      if (fail) {
        await route.fulfill({ status: 503, body: "Unavailable" });
      } else {
        await route.continue();
      }
    });
    await page.goto("/");
    await openSearch(page);
    const input = page.getByRole("searchbox", { name: "Search", exact: true });
    await input.fill("Schema.NET");
    const status = page.locator(".search__feedback [role='status']");
    await expect(
      status.getByRole("heading", { name: "Search is unavailable" }),
    ).toBeVisible();
    await expect(status.locator(".search__feedback-icon")).toBeVisible();
    await expect(status.getByText("Please try again.")).toBeVisible();
    await expectFeedbackVerticallyCentered(page);
    fail = false;
    const retry = page.getByRole("button", { name: "Retry search" });
    await input.press("Tab");
    await expect(retry).toBeFocused();
    await expect(retry).toHaveCSS("outline-style", "solid");
    await retry.press("Enter");
    await expect(input).toBeFocused();
    await expect(page.locator(".search-result__link").first()).toHaveAttribute(
      "href",
      "https://github.com/RehanSaeed/Schema.NET",
    );
  });

  test("Open search", async ({ page }) => {
    await page.goto("/");
    await openSearch(page);

    await expect(
      page.getByRole("searchbox", { name: "Search", exact: true }),
    ).toBeVisible();
  });

  test("Close search", async ({ page }) => {
    await page.goto("/");
    await openSearch(page);
    await page.getByRole("button", { name: "Close Search" }).click();

    await expect(
      page.getByRole("searchbox", {
        name: "Search",
        exact: true,
        includeHidden: true,
      }),
    ).toBeHidden();
  });

  for (const width of [320, 390]) {
    test(`Search results fit the dialog at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      await openSearch(page);
      await page.getByRole("searchbox", { name: "Search" }).fill("Schema.NET");
      const results = page.locator(".search__results");
      await expect(
        results.getByRole("link", { name: /Structured Data using Schema.NET/ }),
      ).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      const overflow = await results.evaluate((list) => {
        const left = list.getBoundingClientRect().left + list.clientLeft;
        const right = left + list.clientWidth;
        const cards = list.querySelectorAll(".search-result__link");
        return Math.max(
          list.scrollWidth - list.clientWidth,
          ...Array.from(cards, (card) => {
            const bounds = card.getBoundingClientRect();
            return Math.max(left - bounds.left, bounds.right - right);
          }),
        );
      });
      expect(overflow).toBeLessThanOrEqual(1);
    });
  }

  for (const width of [390, 1280]) {
    test(`Search preserves the navigation and background layout at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const opener = page.getByRole("button", { name: "Open search" });
      await expect(opener).toBeEnabled();
      await page.evaluate(() => document.fonts.ready);
      const icon = opener.locator("svg");
      await expect(icon).toBeVisible();
      const layout = () =>
        page.evaluate(() => {
          const button =
            document.querySelector<HTMLButtonElement>(".search-button")!;
          return {
            buttonWidth: button.offsetWidth,
            buttonHeight: button.offsetHeight,
            mainTop: document.querySelector("main")!.getBoundingClientRect()
              .top,
            navigationHeight: document
              .querySelector("nav")!
              .getBoundingClientRect().height,
          };
        });
      const before = await layout();

      await openSearch(page);
      await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible();
      await expect(icon).toBeVisible();
      expect(await layout()).toEqual(before);

      await page.getByRole("button", { name: "Close Search" }).click();
      await expect(page.locator(".search-dialogue")).toBeHidden();
      await expect(icon).toBeVisible();
      expect(await layout()).toEqual(before);
    });
  }

  test("Search portfolio", async ({ page }) => {
    await page.goto("/");
    await openSearch(page);
    const input = page.getByRole("searchbox", { name: "Search", exact: true });
    await input.fill("Schema.NET");

    await expect(page.locator(".search-result__link").first()).toHaveAttribute(
      "href",
      "https://github.com/RehanSaeed/Schema.NET",
    );
    await expect(page.locator(".search-result__link").first()).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    const count = await page.locator(".search-result").count();
    await expect(page.locator(".nuxt-announcer")).toHaveText(
      `${count} search ${count === 1 ? "result" : "results"}.`,
    );
  });

  test("Highlights query terms and removes them when results are cleared", async ({
    page,
  }) => {
    await page.goto("/");
    await openSearch(page);
    const input = page.getByRole("searchbox", { name: "Search", exact: true });
    await input.fill("Schema.NET");
    await expect(page.locator(".search-result__link").first()).toHaveAttribute(
      "href",
      "https://github.com/RehanSaeed/Schema.NET",
    );

    const matches = await highlightedMatches(page);
    expect(
      matches.some(
        (match) => match.text.toLowerCase() === "schema" && match.isTitle,
      ),
    ).toBe(true);
    expect(
      matches.some(
        (match) => match.text.toLowerCase() === "schema" && match.isDescription,
      ),
    ).toBe(true);
    expect(matches.some((match) => match.text.toLowerCase() === "net")).toBe(
      true,
    );
    expect(matches.every((match) => !match.text.includes("."))).toBe(true);
    await expect(page.locator(".search-result__title").first()).toContainText(
      "Schema.NET",
    );

    await input.fill("AI");
    await expect(
      page
        .getByRole("dialog", { name: "Search" })
        .getByRole("link", { name: /AI Gone Rogue/ }),
    ).toBeVisible();
    const updatedMatches = await highlightedMatches(page);
    expect(
      updatedMatches.some((match) => match.text.toLowerCase() === "ai"),
    ).toBe(true);
    expect(
      updatedMatches.some((match) => match.text.toLowerCase() === "schema"),
    ).toBe(false);

    await input.fill("zzzznonexistentsearchterm");
    await expect(page.locator(".search-result")).toHaveCount(0);
    await expect
      .poll(() =>
        page.evaluate(() => CSS.highlights.has("search-result-match")),
      )
      .toBe(false);
  });

  test("Highlights reordered terms and clears and restores them on close", async ({
    page,
  }) => {
    await page.goto("/");
    await openSearch(page);
    const input = page.getByRole("searchbox", { name: "Search", exact: true });
    await input.fill("SCHEMA data");
    const result = page.locator(".search-result__link").filter({
      hasText: "Structured Data using Schema.NET",
    });
    await expect(result).toBeVisible();
    await expect
      .poll(async () =>
        (await highlightedMatches(page)).map((match) =>
          match.text.toLowerCase(),
        ),
      )
      .toEqual(expect.arrayContaining(["schema", "data"]));
    await page.getByRole("button", { name: "Close Search" }).click();
    await expect
      .poll(() =>
        page.evaluate(() => CSS.highlights.has("search-result-match")),
      )
      .toBe(false);
    await openSearch(page);
    await expect(input).toHaveValue("SCHEMA data");
    await expect(result).toBeVisible();
    await expect
      .poll(async () => (await highlightedMatches(page)).length)
      .toBeGreaterThan(0);
  });

  test("Highlights a result matched through accent normalisation", async ({
    page,
  }) => {
    await page.route("**/flexsearch.json", (route) =>
      route.fulfill({
        json: [
          {
            id: 1,
            index: "post",
            title: "Café encoding",
            description: "A search example.",
            heroImage: "",
            permalink: "/example/",
          },
        ],
      }),
    );
    await page.goto("/");
    await openSearch(page);
    await page.getByRole("searchbox", { name: "Search" }).fill("cafe");
    await expect(
      page.getByRole("link", { name: /Café encoding/ }),
    ).toBeVisible();
    await expect
      .poll(async () =>
        (await highlightedMatches(page)).map((match) => match.text),
      )
      .toContain("Café");
  });

  for (const missing of ["Highlight", "highlights"] as const) {
    test(`Search remains available when ${missing} is unavailable`, async ({
      page,
    }) => {
      await page.addInitScript((missingApi) => {
        Object.defineProperty(
          missingApi === "Highlight" ? globalThis : CSS,
          missingApi,
          {
            configurable: true,
            value: undefined,
          },
        );
      }, missing);
      const errors: Error[] = [];
      page.on("pageerror", (error) => errors.push(error));
      await page.goto("/");
      await openSearch(page);
      await page
        .getByRole("searchbox", { name: "Search", exact: true })
        .fill("Schema.NET");

      await expect(
        page.locator(".search-result__link").first(),
      ).toHaveAttribute("href", "https://github.com/RehanSaeed/Schema.NET");
      await expect(page.locator(".search-result__title").first()).toContainText(
        "Schema.NET",
      );
      expect(errors).toEqual([]);
    });
  }

  test("Search post", async ({ page }) => {
    await page.goto("/");
    await openSearch(page);
    await page
      .getByRole("searchbox", { name: "Search", exact: true })
      .fill("ASP.NET");
    const dialog = page.locator(".search-dialogue");
    await page.locator(".search-result__link").first().click();

    await expect(
      page.getByRole("searchbox", {
        name: "Search",
        exact: true,
        includeHidden: true,
      }),
    ).toBeHidden();
    await expect(dialog).toHaveJSProperty("open", false);
    expect(
      await dialog.evaluate(
        (element: HTMLDialogElement) => element.getAnimations().length,
      ),
    ).toBe(0);
  });
});
