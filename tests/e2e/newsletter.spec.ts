import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.route("**/*", async (route) => {
    if (route.request().method() === "POST") {
      await route.abort("blockedbyclient");
      throw new Error("Newsletter tests must not submit subscription data");
    }
    await route.fallback();
  });
  await page.goto("/");
});

test("newsletter feedback waits for interaction and clears when corrected", async ({
  page,
}) => {
  const newsletter = page.locator(".newsletter");
  const email = newsletter.getByRole("textbox", { name: "Email address" });
  const error = newsletter.getByText(
    "Enter an email address in the format you@example.com.",
  );
  const subscribe = newsletter.getByRole("button", { name: "Subscribe" });

  await email.scrollIntoViewIfNeeded();
  await expect(newsletter.locator('label[for="email"]')).toHaveText(
    "Email address",
  );
  await expect(newsletter.locator("#newsletter-description")).toBeVisible();
  await expect(email).toHaveAccessibleDescription(
    "Stay up to date! Get all the latest & greatest posts delivered straight to your inbox!",
  );
  await expect(error).toBeHidden();
  await email.focus();
  await expect(error).toBeHidden();
  await email.pressSequentially("not-an-email");
  await subscribe.focus();
  await expect(error).toBeVisible();
  await expect(email).toHaveAccessibleDescription(
    "Enter an email address in the format you@example.com.",
  );
  await expect(email).toHaveCSS("border-top-style", "solid");
  const errorBounds = await error.boundingBox();
  const buttonBounds = await subscribe.boundingBox();
  expect(errorBounds).not.toBeNull();
  expect(buttonBounds).not.toBeNull();
  expect(errorBounds!.y).toBeGreaterThanOrEqual(
    buttonBounds!.y + buttonBounds!.height,
  );

  await subscribe.click();
  await expect(email).toBeFocused();
  await expect(page).toHaveURL(/\/$/);

  await email.fill("reader@example.com");
  await subscribe.focus();
  await expect(error).toBeHidden();
  await expect(email).toHaveCSS("border-top-style", "solid");
  expect(
    await email.evaluate((input: HTMLInputElement) => input.validity.valid),
  ).toBe(true);
});

test("empty newsletter submission exposes feedback and native required validation", async ({
  page,
}) => {
  const newsletter = page.locator(".newsletter");
  const email = newsletter.getByRole("textbox", { name: "Email address" });
  await newsletter.getByRole("button", { name: "Subscribe" }).click();
  await expect(
    newsletter.getByText(
      "Enter an email address in the format you@example.com.",
    ),
  ).toBeVisible();
  await expect(email).toBeFocused();
  expect(
    await email.evaluate(
      (input: HTMLInputElement) => input.validity.valueMissing,
    ),
  ).toBe(true);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`newsletter feedback fits a narrow ${colorScheme} layout in forced colors`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, forcedColors: "active" });
    await page.setViewportSize({ width: 320, height: 900 });
    const newsletter = page.locator(".newsletter");
    const email = newsletter.getByRole("textbox", { name: "Email address" });
    await newsletter.getByRole("button", { name: "Subscribe" }).click();
    const error = newsletter.getByText(
      "Enter an email address in the format you@example.com.",
    );
    await expect(error).toBeVisible();
    await expect(email).toHaveAccessibleDescription(
      "Enter an email address in the format you@example.com.",
    );
    const bounds = await error.boundingBox();
    const buttonBounds = await newsletter
      .getByRole("button", { name: "Subscribe" })
      .boundingBox();
    expect(bounds).not.toBeNull();
    expect(buttonBounds).not.toBeNull();
    expect(bounds!.y).toBeGreaterThanOrEqual(
      buttonBounds!.y + buttonBounds!.height,
    );
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("newsletter retains native validation and interaction-only feedback", async ({
    page,
  }) => {
    const newsletter = page.locator(".newsletter");
    const email = newsletter.getByRole("textbox", { name: "Email address" });
    const error = newsletter.getByText(
      "Enter an email address in the format you@example.com.",
    );
    await email.scrollIntoViewIfNeeded();
    await expect(error).toBeHidden();
    await newsletter.getByRole("button", { name: "Subscribe" }).click();
    await expect(error).toBeVisible();
    await expect(email).toBeFocused();
  });
});
