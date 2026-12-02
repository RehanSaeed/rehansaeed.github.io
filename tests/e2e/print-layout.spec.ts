import { expect, test } from "./fixtures";

test("Print keeps article headings with the following content without making code or tables unbreakable", async ({
  page,
}) => {
  await page.goto("/the-problem-with-csharp-10-implicit-usings/");

  const heading = page.locator(".post__content h2").first();
  const code = page.locator(".post__content pre").first();
  const table = page.locator(".post__content table").first();
  const link = page.locator('.post__content a[href^="http"]').first();

  await expect(heading).toHaveCSS("break-after", "auto");
  await page.emulateMedia({ media: "print" });
  await expect(heading).toHaveCSS("break-after", "avoid-page");
  await expect(code).toHaveCSS("break-inside", "auto");
  await expect(table).toHaveCSS("break-inside", "auto");
  await expect(page.locator(".navigation")).toBeHidden();
  const printedLink = await link.evaluate((element) => ({
    href: element.getAttribute("href"),
    content: getComputedStyle(element, "::after").content,
  }));
  expect(printedLink.href).toMatch(/^http/);
  expect(printedLink.content).toContain(printedLink.href ?? "");
});
