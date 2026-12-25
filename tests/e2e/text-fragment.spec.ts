import type { Page } from "@playwright/test";
import sharp from "sharp";
import { expect, test } from "./fixtures";

const postPath = "/on-the-etiquette-of-pull-request-comments/";
const text = "The next day the developer eagerly opens up";
const dropCapText = "Picture the scene.";

const openFragment = async (
  opener: Page,
  baseURL: string,
  fragment: string,
) => {
  const url = new URL(
    `${postPath}#:~:text=${encodeURIComponent(fragment)}`,
    baseURL,
  ).href;
  await opener.setContent('<a target="_blank" rel="noopener">Open article</a>');
  await opener.locator("a").evaluate((link, href) => {
    link.href = href;
  }, url);
  const [page] = await Promise.all([
    opener.waitForEvent("popup"),
    opener.getByRole("link", { name: "Open article" }).click(),
  ]);
  return page;
};

const countMatchingPixels = (data: Buffer, channels: number, rgb: number[]) => {
  let count = 0;
  for (let index = 0; index < data.length; index += channels) {
    if (
      data[index] === rgb[0] &&
      data[index + 1] === rgb[1] &&
      data[index + 2] === rgb[2]
    ) {
      count++;
    }
  }
  return count;
};

const whenSupported = async (
  supported: boolean,
  check: () => Promise<void>,
) => {
  if (supported) {
    await check();
  }
};

for (const theme of ["light", "dark"] as const) {
  test(`Text fragments use readable ${theme} theme colours without changing selection`, async ({
    page: opener,
    baseURL,
  }) => {
    const page = await openFragment(opener, baseURL!, text);
    await page.emulateMedia({ colorScheme: theme });
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const paragraph = page
      .locator(".prose-paragraph")
      .filter({ hasText: text });
    await expect(paragraph).toBeVisible();

    const styles = await paragraph.evaluate((element) => {
      const target = getComputedStyle(element, "::target-text");
      const selection = getComputedStyle(element, "::selection");
      const root = getComputedStyle(document.documentElement);
      return {
        supported: CSS.supports("selector(::target-text)"),
        targetBackground: target.backgroundColor,
        targetColor: target.color,
        selectionBackground: selection.backgroundColor,
        selectionColor: selection.color,
        expectedBackground: root
          .getPropertyValue("--global-alternate-accent-color")
          .trim(),
        expectedColor: root.getPropertyValue("--global-body-color").trim(),
        expectedSelectionBackground: root
          .getPropertyValue("--global-selection-background-color")
          .trim(),
        expectedSelectionColor: root
          .getPropertyValue("--global-selection-body-color")
          .trim(),
      };
    });

    // Resolve the custom properties to the browser's computed colour format.
    const resolveColor = async (value: string) =>
      page.evaluate((color) => {
        const element = document.createElement("span");
        element.style.color = color;
        document.body.append(element);
        const resolved = getComputedStyle(element).color;
        element.remove();
        return resolved;
      }, value);

    expect(styles.selectionBackground).toBe(
      await resolveColor(styles.expectedSelectionBackground),
    );
    expect(styles.selectionColor).toBe(
      await resolveColor(styles.expectedSelectionColor),
    );
    await whenSupported(styles.supported, async () => {
      expect(styles.targetBackground).toBe(
        await resolveColor(styles.expectedBackground),
      );
      expect(styles.targetColor).toBe(await resolveColor(styles.expectedColor));

      const rgb = styles.targetBackground.match(/\d+/g)?.map(Number);
      const foreground = styles.targetColor.match(/\d+/g)?.map(Number);
      expect(rgb).toHaveLength(3);
      expect(foreground).toHaveLength(3);
      const luminance = (channels: number[]) =>
        channels.reduce((sum, channel, index) => {
          const value = channel / 255;
          const linear =
            value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
          return sum + linear * [0.2126, 0.7152, 0.0722][index]!;
        }, 0);
      const values = [luminance(rgb!), luminance(foreground!)].sort(
        (a, b) => a - b,
      );
      expect((values[1]! + 0.05) / (values[0]! + 0.05)).toBeGreaterThanOrEqual(
        4.5,
      );

      const { data, info } = await sharp(await paragraph.screenshot())
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      expect(countMatchingPixels(data, info.channels, rgb!)).toBeGreaterThan(
        20,
      );
    });
    const selected = await paragraph.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const selection = window.getSelection();
      if (!selection) {
        throw new Error("Text selection is unavailable");
      }
      selection.removeAllRanges();
      selection.addRange(range);
      const result = selection.toString();
      selection.removeAllRanges();
      return result;
    });
    expect(selected).toContain(text);
  });
}

test("Forced colours keep the browser's text-fragment highlight", async ({
  page: opener,
  baseURL,
}) => {
  const page = await openFragment(opener, baseURL!, text);
  await page.emulateMedia({ forcedColors: "active" });
  const paragraph = page.locator(".prose-paragraph").filter({ hasText: text });
  await expect(paragraph).toBeVisible();
  const supported = await page.evaluate(() =>
    CSS.supports("selector(::target-text)"),
  );
  await whenSupported(supported, async () => {
    const withFragment = await paragraph.screenshot();
    await page.goto(postPath);
    const normal = await paragraph.screenshot();
    expect(withFragment.equals(normal)).toBe(false);
  });
});

test("A fragment starting at the drop cap is highlighted", async ({
  page: opener,
  baseURL,
}, testInfo) => {
  const page = await openFragment(opener, baseURL!, dropCapText);
  const paragraph = page
    .locator(".prose-paragraph")
    .filter({ hasText: dropCapText });
  await expect(paragraph).toBeVisible();
  const styles = await paragraph.evaluate((element) => ({
    supported: CSS.supports("selector(::target-text)"),
    background: getComputedStyle(element, "::target-text").backgroundColor,
  }));
  await whenSupported(styles.supported, async () => {
    const rgb = styles.background.match(/\d+/g)?.map(Number);
    expect(rgb).toHaveLength(3);
    const { data, info } = await sharp(await paragraph.screenshot())
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    test.fail(
      ["chrome", "edge"].includes(testInfo.project.name),
      "Chromium does not highlight text starting at the initial-letter or floated drop cap.",
    );
    expect(countMatchingPixels(data, info.channels, rgb!)).toBeGreaterThan(20);
  });
});
