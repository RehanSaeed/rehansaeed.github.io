import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(
    (url) => url.origin !== new URL(baseURL!).origin,
    (route) => route.fulfill({ status: 204 }),
  );
});

for (const theme of ["light", "dark"] as const) {
  test(`Main-bundle code styles stay inside content in ${theme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("button", { name: "Open search" }),
    ).toBeEnabled();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await page.evaluate(() => {
      const fixture = document.createElement("section");
      fixture.id = "scope-code-fixture";
      fixture.innerHTML = `
        <div class="post__content">
          <div class="code-title">Article code</div>
          <pre class="language-js"><code>const value = 1;</code></pre>
        </div>
        <div class="code-title">Unrelated title</div>`;
      document.querySelector("main")!.append(fixture);
    });
    const fixture = page.locator("#scope-code-fixture");
    const articleTitle = fixture.locator(".post__content .code-title");
    const unrelatedTitle = fixture.locator(":scope > .code-title");
    await expect(articleTitle).toHaveCSS("position", "relative");
    await expect(unrelatedTitle).toHaveCSS("position", "static");
    await expect(unrelatedTitle).toHaveCSS("margin-block-end", "0px");
    expect(
      await articleTitle.evaluate((e) => getComputedStyle(e).fontFamily),
    ).not.toBe(
      await unrelatedTitle.evaluate((e) => getComputedStyle(e).fontFamily),
    );
    await expect(fixture.locator("pre")).toHaveCSS(
      "background-color",
      theme === "dark" ? "rgb(40, 41, 35)" : "rgb(255, 255, 255)",
    );
  });

  test(`Nested callouts do not inherit outer title selectors in ${theme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("button", { name: "Open search" }),
    ).toBeEnabled();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await page.evaluate(() => {
      const fixture = document.createElement("section");
      fixture.id = "scope-callout-fixture";
      fixture.className = "custom-block danger";
      fixture.innerHTML = `
        <p class="custom-block-title">Outer warning</p>
        <div class="custom-block">
          <p class="custom-block-title">Nested neutral title</p>
        </div>
        <div class="custom-block tip">
          <p class="custom-block-title">Nested tip title</p>
        </div>`;
      document.querySelector(".post__content")!.append(fixture);
    });
    const fixture = page.locator("#scope-callout-fixture");
    const neutral = fixture.locator(":scope > .custom-block:not(.tip)");
    await expect(neutral.locator(".custom-block-title")).toHaveCSS(
      "color",
      await neutral.evaluate((e) => getComputedStyle(e).color),
    );
    const tip = fixture.locator(":scope > .tip");
    const expectedTipColor = await page
      .locator(".custom-block.tip > .custom-block-title")
      .first()
      .evaluate((element) => getComputedStyle(element).color);
    await expect(tip.locator(".custom-block-title")).toHaveCSS(
      "color",
      expectedTipColor,
    );
  });
}

test("Nested tables do not inherit outer table row styles", async ({
  page,
}) => {
  await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("button", { name: "Open search" })).toBeEnabled();
  await page.evaluate(() => {
    const fixture = document.createElement("div");
    fixture.id = "scope-table-fixture";
    fixture.innerHTML = `
      <table>
        <tbody>
          <tr><td>
            <table>
              <thead><tr><th>First</th></tr><tr><th>Second</th></tr></thead>
              <tbody><tr><td>First</td></tr><tr><td>Second</td></tr></tbody>
            </table>
          </td></tr>
          <tr><td>Outer second row</td></tr>
        </tbody>
      </table>`;
    document.querySelector("main")!.append(fixture);
  });
  const fixture = page.locator("#scope-table-fixture");
  const nested = fixture.locator("table table");
  await expect(nested).toHaveCSS("display", "block");
  await expect(nested.locator("thead tr").nth(1)).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  const outerStripe = fixture.locator(":scope > table > tbody > tr").nth(1);
  await expect(nested.locator("tbody > tr").nth(1)).toHaveCSS(
    "background-color",
    await outerStripe.evaluate((row) => getComputedStyle(row).backgroundColor),
  );
});

test("Component element classes do not style unrelated markup outside their root", async ({
  page,
}) => {
  await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("button", { name: "Open search" })).toBeEnabled();
  const actual = page.locator(".heading__link").first();
  await expect(actual).toHaveCSS("text-decoration-line", "none");
  await page.evaluate(() => {
    const fixture = document.createElement("a");
    fixture.id = "scope-unrelated-heading-link";
    fixture.className = "heading__link";
    fixture.href = "/cheat-sheet/";
    fixture.textContent = "An ordinary link, not a heading";
    document.querySelector("main")!.append(fixture);
  });
  await expect(page.locator("#scope-unrelated-heading-link")).not.toHaveCSS(
    "text-decoration-line",
    "none",
  );
});

test("Table of contents styles do not leak to links outside its root", async ({
  page,
}) => {
  await page.goto("/css-general-rules-of-thumb/", {
    waitUntil: "domcontentloaded",
  });
  await expect(page.getByRole("button", { name: "Open search" })).toBeEnabled();
  await expect(page.locator(".table-of-contents__link").first()).toHaveCSS(
    "display",
    "block",
  );
  await page.evaluate(() => {
    const link = document.createElement("a");
    link.id = "scope-unrelated-contents-link";
    link.className = "table-of-contents__link";
    link.href = "#";
    link.textContent = "An ordinary link, not a contents entry";
    document.querySelector("main")!.append(link);
  });
  await expect(page.locator("#scope-unrelated-contents-link")).toHaveCSS(
    "display",
    "inline",
  );
});

test("Parent styles retain their intended overrides on shared components", async ({
  page,
}) => {
  await page.goto("/cheat-sheet/", { waitUntil: "domcontentloaded" });
  const home = page.locator(".navigation__image-container");
  await expect(home).toHaveCSS("line-height", "0px");

  const author = page.locator(".author");
  const title = author.locator(".author__site-title");
  await expect
    .poll(() =>
      title.evaluate((element) => {
        const titleSize = Number.parseFloat(getComputedStyle(element).fontSize);
        const parentSize = Number.parseFloat(
          getComputedStyle(element.parentElement!).fontSize,
        );
        return titleSize / parentSize;
      }),
    )
    .toBeCloseTo(2.5, 2);
});
