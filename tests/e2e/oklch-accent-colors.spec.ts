import { expect, test } from "./fixtures";

test("Accent colours retain the original palette on standard and wide-gamut displays", async ({
  page,
}) => {
  await page.goto("/");
  const palettes = await page.evaluate(() => {
    const root = document.documentElement;
    const originalTheme = root.dataset.theme;
    const mediaRules: CSSMediaRule[] = [];
    const collect = (rules: CSSRuleList) => {
      for (const rule of rules) {
        if (
          rule instanceof CSSMediaRule &&
          rule.conditionText.includes("color-gamut: p3") &&
          rule.cssText.includes("--global-accent-color")
        ) {
          mediaRules.push(rule);
        }
        if (rule instanceof CSSGroupingRule) {
          collect(rule.cssRules);
        }
      }
    };
    for (const sheet of document.styleSheets) {
      collect(sheet.cssRules);
    }

    const originalMedia = mediaRules.map((rule) => rule.media.mediaText);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas colour conversion is unavailable");
    }
    const toRgb = (color: string) => {
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data).slice(0, 3);
    };
    const read = () =>
      ["light", "dark"].map((theme) => {
        root.dataset.theme = theme;
        const styles = getComputedStyle(root);
        const accent = styles.getPropertyValue("--global-accent-color").trim();
        const alternate = styles
          .getPropertyValue("--global-alternate-accent-color")
          .trim();
        return {
          accent,
          accentRgb: toRgb(accent),
          alternateRgb: toRgb(alternate),
          link: styles.getPropertyValue("--global-link-color").trim(),
          selection: styles
            .getPropertyValue("--global-selection-background-color")
            .trim(),
        };
      });

    try {
      const native = read();
      for (const rule of mediaRules) {
        rule.media.mediaText = "all";
      }
      return {
        native,
        wideGamut: read(),
        originalColors: [toRgb("hsl(264 82% 50%)"), toRgb("hsl(254 100% 87%)")],
        supportsOklch: CSS.supports("color", "oklch(0.5 0.1 290)"),
      };
    } finally {
      mediaRules.forEach((rule, index) => {
        rule.media.mediaText = originalMedia[index]!;
      });
      if (originalTheme === undefined) {
        delete root.dataset.theme;
      } else {
        root.dataset.theme = originalTheme;
      }
    }
  });

  for (const palette of [palettes.native, palettes.wideGamut]) {
    for (const [index, theme] of palette.entries()) {
      expect(theme.accent.startsWith("oklch(")).toBe(palettes.supportsOklch);
      expect(theme.link).toBe(theme.accent);
      expect(theme.selection).toBe(theme.accent);
      for (const [channel, value] of theme.accentRgb.entries()) {
        expect(
          Math.abs(value - palettes.originalColors[index]![channel]!),
        ).toBeLessThanOrEqual(1);
      }
      for (const [channel, value] of theme.alternateRgb.entries()) {
        expect(
          Math.abs(value - palettes.originalColors[1 - index]![channel]!),
        ).toBeLessThanOrEqual(1);
      }
    }
  }
});

test("Theme colours preserve their original sRGB values and transparency", async ({
  page,
}) => {
  await page.goto("/");
  const palettes = await page.evaluate(() => {
    const root = document.documentElement;
    const previousTheme = root.dataset.theme;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas colour conversion is unavailable");
    }
    const rgba = (color: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const alpha = context.getImageData(0, 0, 1, 1).data[3]!;
      return [
        ...["black", "white"].flatMap((background) => {
          context.fillStyle = background;
          context.fillRect(0, 0, 1, 1);
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
        }),
        alpha,
      ];
    };
    const cases = [
      {
        theme: "light",
        tokens: [
          ["--global-background-color", "hsl(216 24% 98%)"],
          ["--global-body-color", "hsl(0 0% 27%)"],
          ["--global-border-color", "hsl(0 0% 0% / 0.1)"],
          ["--global-warning-background-color", "hsl(50 100% 70% / 0.3)"],
          ["--global-shadow-color-opaque", "hsl(0 0% 15%)"],
        ],
      },
      {
        theme: "dark",
        tokens: [
          ["--global-background-color", "hsl(207 62% 14%)"],
          ["--global-body-color", "hsl(203 20% 90%)"],
          ["--global-border-color", "hsl(0 0% 100% / 0.1)"],
          ["--global-warning-background-color", "hsl(50 100% 46% / 0.3)"],
          ["--global-shadow-color-opaque", "hsl(0 0% 85%)"],
        ],
      },
    ];
    try {
      return cases.flatMap(({ theme, tokens }) => {
        root.dataset.theme = theme;
        const styles = getComputedStyle(root);
        return tokens.map(([name, original]) => ({
          name,
          theme,
          actual: rgba(styles.getPropertyValue(name!)),
          expected: rgba(original!),
        }));
      });
    } finally {
      if (previousTheme === undefined) {
        delete root.dataset.theme;
      } else {
        root.dataset.theme = previousTheme;
      }
    }
  });
  expect(palettes).toHaveLength(10);
  for (const { actual, expected, name, theme } of palettes) {
    for (const [channel, value] of actual.entries()) {
      expect(
        Math.abs(value - expected[channel]!),
        `${theme} ${name} channel ${channel}`,
      ).toBeLessThanOrEqual(1);
    }
  }
});
