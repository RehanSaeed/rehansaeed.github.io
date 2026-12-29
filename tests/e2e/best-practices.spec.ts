import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { delayClientScripts, expect, test } from "./fixtures";
import { parse } from "yaml";
import {
  normalizeVideoParagraphs,
  timeToRead,
} from "../../modules/blog-content/fields";
import { workflowSchema } from "./data";
import { z } from "zod";

const postPath = "/on-the-etiquette-of-pull-request-comments/";

test.describe("Nuxt best practices", () => {
  test("Declares generic and Apple web app capability metadata", async ({
    page,
  }) => {
    const deprecatedWarnings: string[] = [];
    page.on("console", (message) => {
      if (/apple-mobile-web-app-capable.*deprecated/i.test(message.text())) {
        deprecatedWarnings.push(message.text());
      }
    });
    await page.goto(postPath);
    await expect(
      page.locator('meta[name="mobile-web-app-capable"]'),
    ).toHaveAttribute("content", "yes");
    await expect(
      page.locator('meta[name="apple-mobile-web-app-capable"]'),
    ).toHaveAttribute("content", "yes");
    expect(deprecatedWarnings).toEqual([]);
  });

  test("Inlines the initial payload without preloading it and fetches payloads on navigation", async ({
    page,
    request,
  }) => {
    const html = await (await request.get("/")).text();
    expect(html).not.toMatch(/<link[^>]*_payload\.json[^>]*>/);
    expect(html).toMatch(/<script[^>]*id="__NUXT_DATA__"/);
    expect(html).not.toMatch(/<script[^>]*id="__NUXT_DATA__"[^>]*data-src=/);

    // Nuxt skips speculative link prefetch in save-data mode, but still fetches on navigation.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "connection", {
        value: { saveData: true },
      });
    });

    const payloadRequests: string[] = [];
    page.on("request", (pageRequest) => {
      const { pathname } = new URL(pageRequest.url());
      if (pathname.endsWith("/_payload.json")) {
        payloadRequests.push(pathname);
      }
    });
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "Open search", exact: true }),
    ).toBeEnabled();
    expect(payloadRequests).not.toContain("/_payload.json");
    const link = page.locator(".post-card__title").first().getByRole("link");
    const destination = await link.getAttribute("href");
    const destinationPayload = `${destination}_payload.json`;
    expect(payloadRequests).not.toContain(destinationPayload);
    const payload = page.waitForResponse(
      (response) =>
        response.request().resourceType() === "fetch" &&
        new URL(response.url()).pathname === destinationPayload,
    );
    await link.click();
    expect((await payload).ok()).toBe(true);
    await expect(page).toHaveURL(destination!);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("Uses the same referrer policy in HTML as the production header", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const referrer = page.locator('meta[name="referrer"]');
    await expect(referrer).toHaveCount(1);
    await expect(referrer).toHaveAttribute(
      "content",
      "strict-origin-when-cross-origin",
    );
  });

  for (const width of [375, 1280]) {
    const position = width === 1280 ? "x" : "y";
    const dimension = width === 1280 ? "width" : "height";
    for (const colorScheme of ["light", "dark"] as const) {
      test(`Footer fits ${width}px in ${colorScheme} mode before and after rendering`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme });
        await page.goto("/");
        await expect
          .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
          .toBe(width);
        const newsletter = page.locator(".newsletter");
        await newsletter.scrollIntoViewIfNeeded();
        const email = newsletter.getByRole("textbox", {
          name: "Email address",
        });
        const initialWidth = (await email.boundingBox())!.width;
        const supportsFieldSizing = await page.evaluate(() =>
          CSS.supports("field-sizing", "content"),
        );
        await email.fill(`${"reader".repeat(30)}@example.com`);
        await expect
          .poll(async () => (await email.boundingBox())!.width - initialWidth)
          .toBeGreaterThanOrEqual(Number(supportsFieldSizing));
        const gap = await newsletter
          .locator(".newsletter__form")
          .evaluate((form) =>
            Number.parseFloat(getComputedStyle(form).columnGap),
          );
        await expect
          .poll(async () => {
            const inputBounds = (await email.boundingBox())!;
            const buttonBounds = (await newsletter
              .getByRole("button", { name: "Subscribe" })
              .boundingBox())!;
            return (
              buttonBounds[position] -
              inputBounds[position] -
              inputBounds[dimension]
            );
          })
          .toBeCloseTo(gap, 0);
        for (const control of await newsletter
          .locator('input[type="email"], button[type="submit"]')
          .all()) {
          const bounds = await control.boundingBox();
          expect(bounds).not.toBeNull();
          expect(bounds!.x).toBeGreaterThanOrEqual(0);
          expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
        }
        await expect
          .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
          .toBe(width);
      });
    }
  }

  test("Keeps JavaScript controls disabled until their handlers are attached", async ({
    page,
  }) => {
    const scripts = await delayClientScripts(page);
    try {
      await page.goto("/", { waitUntil: "commit" });
      const open = page.getByRole("button", { name: "Open search" });
      await expect(open).toBeDisabled();
      await expect(
        page.locator('.newsletter button[type="submit"]'),
      ).toBeEnabled();
      scripts.resume();
      await expect(open).toBeEnabled();
      await open.click();
      await expect(
        page.getByRole("searchbox", { name: "Search", exact: true }),
      ).toBeVisible();
    } finally {
      await scripts.dispose();
    }
  });

  test("Announces client-side route changes", async ({ page }) => {
    await page.goto("/");
    await page
      .locator("nav")
      .getByRole("link", { name: "About", exact: true })
      .click();
    await expect(page).toHaveURL(/\/about\/$/);
    await expect(page.locator("h1#about")).toBeVisible();

    const announcer = page.locator(
      '.nuxt-route-announcer [aria-live="polite"]',
    );
    await expect(announcer).toHaveCount(1);
    await expect(announcer).toContainText("About - Muhammad Rehan Saeed");
  });

  for (const width of [375, 1280]) {
    test(`Skip link stays out of the layout on refresh at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto("/");
      const scripts = await delayClientScripts(page);
      try {
        await page.reload({ waitUntil: "commit" });
        const skipLink = page.getByRole("link", { name: "Skip to content" });
        const main = page.locator("main#main");
        const navigation = page.locator(".navigation");
        await expect(skipLink).toHaveCSS("position", "absolute");
        await expect
          .poll(async () => {
            const bounds = await skipLink.boundingBox();
            return bounds && bounds.y + bounds.height;
          })
          .toBeLessThanOrEqual(0);
        await expect
          .poll(() =>
            page.evaluate(() => document.fonts.check("16px Audiowide")),
          )
          .toBe(true);
        const mainBounds = await main.boundingBox();
        const navigationBounds = await navigation.boundingBox();
        expect(mainBounds).not.toBeNull();
        expect(navigationBounds).not.toBeNull();

        await page.keyboard.press("Tab");
        await expect(skipLink).toBeFocused();
        await expect(skipLink).toBeInViewport({ ratio: 1 });
        expect((await main.boundingBox())?.y).toBe(mainBounds!.y);
        expect(await navigation.boundingBox()).toEqual(navigationBounds);

        scripts.resume();
        await expect(
          page.getByRole("button", { name: "Open search" }),
        ).toBeEnabled();
        await expect(skipLink).toHaveCSS("position", "absolute");
        expect((await main.boundingBox())?.y).toBe(mainBounds!.y);
        expect(await navigation.boundingBox()).toEqual(navigationBounds);
        await page.keyboard.press("Enter");
        await expect(main).toBeFocused();
      } finally {
        await scripts.dispose();
      }
    });
  }

  test("Preloads the post hero with dimensions and high priority", async ({
    page,
  }) => {
    await page.goto(postPath);
    const hero = page.locator("img.post__photo");
    await expect(hero).toHaveAttribute("width", "1600");
    await expect(hero).toHaveAttribute("height", /^[1-9]\d*$/);
    await expect(hero).toHaveAttribute("loading", "eager");
    await expect(hero).toHaveAttribute("fetchpriority", "high");
    await expect(
      page.locator('link[rel="preload"][as="image"][fetchpriority="high"]'),
    ).toHaveCount(1);
    await expect
      .poll(() =>
        hero.evaluate(
          (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
        ),
      )
      .toBe(true);
  });

  test("Preloads Audiowide with metric-adjusted operating-system fallbacks", async ({
    page,
  }) => {
    const response = await page.goto(postPath);
    const html = await response!.text();
    const preload = page.locator('link[rel="preload"][as="font"]');
    await expect(preload).toHaveCount(1);
    const href = await preload.getAttribute("href");
    expect(href).toMatch(/^\/_nuxt\/fonts\/[^/]+\.woff2$/);
    expect(html).toContain("size-adjust:");
    expect(html).toContain("ascent-override:");
    expect(html).not.toContain("fonts.googleapis.com");
    expect(html).not.toContain("fonts.gstatic.com");

    const files = readdirSync(join(process.cwd(), "dist", "_nuxt", "fonts"));
    expect(files).toContain(href!.split("/").at(-1));
    expect(html).not.toContain("Michroma");
    const systemFallbackFace = html.match(
      /font-family:Audiowide Fallback[^}]+/,
    )?.[0];
    expect(systemFallbackFace).toContain("src:local(");
    expect(systemFallbackFace).not.toContain("url(");
    expect(readFileSync(join(process.cwd(), "dist", href!.slice(1)))).toEqual(
      readFileSync(
        join(
          process.cwd(),
          "node_modules",
          "@fontsource",
          "audiowide",
          "files",
          "audiowide-latin-400-normal.woff2",
        ),
      ),
    );
    const heading = page.locator("h1").first();
    const headingFamily = await heading.evaluate(
      (element) => getComputedStyle(element).fontFamily,
    );
    const headingFamilies = headingFamily
      .split(",")
      .map((family) => family.trim().replace(/^["']|["']$/g, ""));
    expect(headingFamilies[0]).toBe("Audiowide");
    expect(headingFamilies[1]).toBe("Audiowide Fallback: Segoe UI");
    expect(headingFamilies.at(-1)).toBe("system-ui");
    expect(headingFamilies).not.toContain("Audiowide Fallback: Verdana");
    expect(html).toContain("local(Segoe UI)");
    expect(html).toContain("local(Helvetica Neue)");
    expect(html).toContain("local(Noto Sans)");
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    expect(
      await page.evaluate(() =>
        [...document.fonts].some(
          (face) => face.family === "Audiowide" && face.status === "loaded",
        ),
      ),
    ).toBe(true);
  });

  test("Self-hosts variable code fonts with normal, bold and italic support", async ({
    page,
  }) => {
    const fontRequests: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "font") {
        fontRequests.push(request.url());
      }
    });
    await page.goto("/cheat-sheet/");
    const code = page.locator('pre[class*="language-"] code').first();
    await expect(code).toBeVisible();
    expect(
      await code.evaluate((element) => getComputedStyle(element).fontFamily),
    ).toMatch(/^"?Cascadia Code Variable"?,/);
    const faces = await page.evaluate(async () => {
      for (const style of ["normal 400", "normal 700", "italic 400"]) {
        const loaded = await document.fonts.load(
          `${style} 16px "Cascadia Code Variable"`,
          "const example = 123;",
        );
        if (loaded.length === 0) {
          throw new Error(`Cascadia Code did not resolve for ${style}.`);
        }
      }
      return [...document.fonts]
        .filter((face) => face.family === "Cascadia Code Variable")
        .map((face) => ({
          style: face.style,
          weight: face.weight,
          status: face.status,
        }));
    });
    expect(faces).toEqual(
      expect.arrayContaining(
        ["normal", "italic"].map((style) => ({
          style,
          weight: "200 700",
          status: "loaded",
        })),
      ),
    );
    expect(fontRequests.length).toBeGreaterThanOrEqual(3);
    for (const url of fontRequests) {
      expect(new URL(url).origin).toBe(new URL(page.url()).origin);
      expect(new URL(url).pathname).toMatch(
        /^\/_nuxt\/(?:fonts\/)?[^/]+\.woff2$/,
      );
    }
    const files = readdirSync(
      join(process.cwd(), "dist", "_nuxt", "fonts"),
    ).map((file) =>
      readFileSync(join(process.cwd(), "dist", "_nuxt", "fonts", file)),
    );
    for (const style of ["normal", "italic"]) {
      const source = readFileSync(
        join(
          process.cwd(),
          "node_modules",
          "@fontsource-variable",
          "cascadia-code",
          "files",
          `cascadia-code-latin-wght-${style}.woff2`,
        ),
      );
      expect(files.some((file) => file.equals(source))).toBe(true);
    }
  });

  test("Runs lint in CI and before committing supported source files", () => {
    const workflow = workflowSchema.parse(
      parse(
        readFileSync(
          join(process.cwd(), ".github", "workflows", "build.yml"),
          "utf8",
        ),
      ),
    );
    expect(workflow.jobs.quality!.steps).toContainEqual({
      name: "Lint",
      run: "npm run lint",
    });
    const packageJson = z
      .object({
        scripts: z.record(z.string(), z.string()),
        "lint-staged": z.record(
          z.string(),
          z.union([z.string(), z.array(z.string())]),
        ),
      })
      .parse(
        JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")),
      );
    expect(packageJson.scripts.lint).toBe("eslint . --max-warnings=0");
    expect(packageJson["lint-staged"]["*.{js,mjs,cjs,ts,mts,cts,vue}"]).toEqual(
      ["eslint --fix --max-warnings=0", "prettier --write"],
    );
  });

  test("Post payload omits unused raw Markdown without removing feed content", async ({
    request,
  }) => {
    const response = await request.get(`${postPath}_payload.json`);
    expect(response.ok()).toBe(true);
    const payload = z.array(z.unknown()).parse(await response.json());
    const post = payload.find(
      (value: unknown) =>
        value !== null &&
        typeof value === "object" &&
        "permalink" in value &&
        "body" in value,
    );
    expect(post).toBeDefined();
    expect(post).not.toHaveProperty("rawbody");
    expect(post).toHaveProperty("stem");
    expect(post).toHaveProperty("extension");
    const feed = await request.get("/feed.json");
    expect(feed.ok()).toBe(true);
    const feedData = z
      .object({
        items: z.array(z.object({ content_html: z.string() })),
      })
      .parse(await feed.json());
    expect(feedData.items[0]!.content_html).toContain("<p>");
  });

  test("Video paragraphs retain their content in flow containers without changing normal paragraphs", () => {
    const nodes: Parameters<typeof normalizeVideoParagraphs>[0] = [
      [
        "blockquote",
        {},
        [
          "p",
          { id: "demonstration" },
          "Before ",
          [
            "video",
            { src: "/demo.mp4" },
            ["a", { href: "/demo.mp4" }, "Watch"],
          ],
          " after.",
        ],
        ["p", {}, "An ordinary paragraph."],
      ],
      ["figure", {}, ["video", { src: "/captioned.mp4" }]],
    ];
    normalizeVideoParagraphs(nodes);
    expect(nodes).toEqual([
      [
        "blockquote",
        {},
        [
          "div",
          { id: "demonstration" },
          "Before ",
          [
            "video",
            { src: "/demo.mp4" },
            ["a", { href: "/demo.mp4" }, "Watch"],
          ],
          " after.",
        ],
        ["p", {}, "An ordinary paragraph."],
      ],
      ["figure", {}, ["video", { src: "/captioned.mp4" }]],
    ]);
  });

  test("Renders every Mermaid diagram after hydration and client navigation", async ({
    page,
  }) => {
    await page.route(
      /^https:\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/embed\//,
      (route) =>
        route.fulfill({
          contentType: "text/html",
          body: "<!doctype html><title>YouTube player test double</title>",
        }),
    );
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (/hydration|\[Vue warn\]/i.test(message.text())) {
        errors.push(message.text());
      }
    });
    const response = await page.goto("/cheat-sheet/");
    expect(await response!.text()).toContain("<pre>flowchart TD");
    const diagrams = page.locator(".mermaid svg");
    await expect(diagrams).toHaveCount(2, { timeout: 15_000 });
    for (const diagram of await diagrams.all()) {
      await expect(diagram).toBeAttached();
      await expect(diagram).toHaveAttribute("viewBox", /.+/);
    }
    const ids = await diagrams.evaluateAll((nodes) =>
      nodes.map((node) => node.id),
    );
    expect(new Set(ids).size).toBe(2);
    await expect(page.locator(".mermaid [role=alert]")).toHaveCount(0);

    await page
      .locator("nav")
      .getByRole("link", { name: "About", exact: true })
      .click();
    await expect(page).toHaveURL(/\/about\/$/);
    await expect(page.locator("h1#about")).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/cheat-sheet\/$/);
    await expect(diagrams).toHaveCount(2, { timeout: 15_000 });
    expect(errors).toEqual([]);
  });

  test("Counts Mermaid source in reading time without counting it twice", () => {
    const code = "word ".repeat(460);
    expect(
      timeToRead({
        value: [["mermaid-diagram", { code }, code]],
      }),
    ).toBe(2);
    expect(timeToRead({ value: [["mermaid-diagram", { code }]] })).toBe(2);
  });

  test("Does not publish source maps or a bundle analysis report", () => {
    expect(
      readdirSync(join(process.cwd(), "dist"), { recursive: true }).filter(
        (path) => /\.map$|(^|[\\/])report\.html$/.test(String(path)),
      ),
    ).toEqual([]);
    const workflow = readFileSync(
      join(process.cwd(), ".github/workflows/build.yml"),
      "utf8",
    );
    expect(workflow).not.toContain("google.com/ping");
    expect(workflow).not.toContain("bing.com/ping");
  });

  test("Defers expensive PR workflows until ready for review", () => {
    for (const [file, job] of [
      ["build.yml", "build"],
      ["codeql-analysis.yml", "analyze"],
    ] as const) {
      const workflow = workflowSchema.parse(
        parse(
          readFileSync(
            join(process.cwd(), ".github", "workflows", file),
            "utf8",
          ),
        ),
      );
      expect(workflow.on!.pull_request.types).toEqual([
        "opened",
        "synchronize",
        "reopened",
        "ready_for_review",
      ]);
      expect(workflow.jobs[job]!.if).toBe(
        file === "build.yml"
          ? "(github.event_name != 'pull_request' || !github.event.pull_request.draft) && !(github.event_name == 'workflow_dispatch' && inputs.diagnostic_run != '')"
          : "github.event_name != 'pull_request' || !github.event.pull_request.draft",
      );
    }
  });
});
