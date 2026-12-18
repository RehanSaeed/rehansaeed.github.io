import { expect, test } from "./fixtures";

const postPath = "/on-the-etiquette-of-pull-request-comments/";

test("Uses pretty wrapping for prose only when supported", async ({ page }) => {
  await page.goto(postPath);
  const paragraph = page.locator(".prose-paragraph").nth(1);
  const supportsPrettyWrapping = await page.evaluate(() =>
    CSS.supports("text-wrap", "pretty"),
  );
  await expect(paragraph).toHaveCSS(
    "text-wrap-style",
    supportsPrettyWrapping ? "pretty" : "auto",
  );
});

test("Article links skip spaces progressively without changing navigation", async ({
  page,
}) => {
  await page.goto(postPath);
  const link = page
    .locator("article p a")
    .filter({ hasText: "keystrokes before I die" })
    .first();
  await expect(link).toBeVisible();
  await expect(link).toHaveCSS("text-decoration-line", "underline");
  const support = await page.evaluate(() => ({
    supported: CSS.supports("text-decoration-skip-spaces", "all"),
    initial: getComputedStyle(document.documentElement).getPropertyValue(
      "text-decoration-skip-spaces",
    ),
  }));
  await expect(link).toHaveCSS(
    "text-decoration-skip-spaces",
    support.supported ? "all" : support.initial,
  );
  const destination = await link.getAttribute("href");
  expect(destination).toBeTruthy();
  await link.focus();
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS("text-decoration-line", "underline");
  await expect(link).toHaveAttribute("href", destination!);

  const navigationLink = page.locator("header a[href]").first();
  await expect(navigationLink).toHaveCSS(
    "text-decoration-skip-spaces",
    support.initial,
  );
});
