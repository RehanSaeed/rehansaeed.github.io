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
