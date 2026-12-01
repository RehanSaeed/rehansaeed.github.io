import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { encode, decode } from "../../app/framework/obfuscate";
import { nextUrl, previousUrl } from "../../app/framework/paging";

test("Email obfuscation retains its existing hexadecimal format", () => {
  expect(encode("a@b.co", 170)).toBe("aacbeac884c9c5");
  expect(decode("aacbeac884c9c5")).toBe("a@b.co");
  expect(decode(encode("reader@example.com", 170))).toBe("reader@example.com");
});

test("Pagination keeps the homepage URL and omits unavailable neighbours", () => {
  const first = {
    currentPage: 1,
    totalPages: 3,
    hasPreviousPage: false,
    hasNextPage: true,
  };
  expect(previousUrl(first)).toBeUndefined();
  expect(nextUrl(first)).toBe("/2/");
  const second = { ...first, currentPage: 2, hasPreviousPage: true };
  expect(previousUrl(second)).toBe("/");
  expect(previousUrl(second, "https://rehansaeed.com")).toBe(
    "https://rehansaeed.com/",
  );
  expect(nextUrl(second, "https://rehansaeed.com")).toBe(
    "https://rehansaeed.com/3/",
  );
  expect(
    nextUrl({ ...second, currentPage: 3, hasNextPage: false }),
  ).toBeUndefined();
});

test("Node can parse every TypeScript utility without a transpiler", () => {
  const scripts = readdirSync("scripts", { recursive: true })
    .map(String)
    .filter((file) => file.endsWith(".mts"));
  expect(scripts.length).toBeGreaterThan(0);
  for (const file of scripts) {
    expect(() =>
      execFileSync(process.execPath, ["--check", join("scripts", file)], {
        stdio: "pipe",
      }),
    ).not.toThrow();
  }
});

test("Streaming tools retain the empty layout, query settings and input events", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(
    "/streaming/border/?hue1=120&hue2=240&border-width=12&width=640&height=360",
  );
  await expect(page.locator("main#empty .border")).toBeVisible();
  await expect(page.locator(".border")).toHaveCSS("--hue1", "120");
  await expect(page.locator(".border")).toHaveCSS("--hue2", "240");
  await expect(page.locator(".border")).toHaveCSS("--border-width", "12px");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, follow",
  );

  await page.goto(
    "/streaming/thumbnail/?title=TypeScript&subtitle=Migration&title-font-size=2&background=dark",
  );
  await expect(page.locator("main#empty .thumbnail")).toBeVisible();
  await expect(page.locator(".thumbnail-title__title")).toHaveText(
    "TypeScript",
  );
  await expect(page.locator(".thumbnail-title__subtitle")).toHaveText(
    "Migration",
  );
  await expect(page.locator(".thumbnail")).toHaveClass(
    /thumbnail--background-dark/,
  );
  await page.locator(".thumbnail-options__input").fill("light");
  await expect(page.locator(".thumbnail")).toHaveClass(
    /thumbnail--background-light/,
  );
  expect(errors).toEqual([]);
});

test("Streaming border preserves HSL query colours in its OKLCH gradient", async ({
  page,
}) => {
  await page.goto(
    "/streaming/border/?hue1=120&saturation1=100&lightness1=50&hue2=240&saturation2=120&lightness2=30",
  );
  const colors = await page.locator(".border").evaluate((element) => {
    const styles = getComputedStyle(element);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas colour conversion is unavailable");
    }
    const rgb = (color: string) => {
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const gradient = styles.getPropertyValue("--gradient");
    const colors = [
      ...gradient.matchAll(
        /oklch\(\s*from\s+hsl\((?:[^()]|\([^()]*\))*\)\s*l\s+c\s+h\s*\)/g,
      ),
    ].map(([color]) => color);
    return {
      gradient,
      actual: colors.map(rgb),
      expected: [rgb("hsl(120 100% 50%)"), rgb("hsl(240 120% 30%)")],
    };
  });

  expect(colors.gradient).toContain("in srgb");
  expect(colors.actual).toHaveLength(2);
  for (const [index, actual] of colors.actual.entries()) {
    for (const [channel, value] of actual.entries()) {
      expect(
        Math.abs(value - colors.expected[index]![channel]!),
      ).toBeLessThanOrEqual(1);
    }
  }
});
