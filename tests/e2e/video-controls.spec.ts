import { expect, test, type Locator, type Page } from "@playwright/test";

const videoLabel =
  "ThreeUI demonstration of interactive Three.js components and landing pages";

const setVideoTheme = async (page: Page, theme: string) => {
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", /^(light|dark)$/);
  if ((await html.getAttribute("data-theme")) !== theme) {
    await page.getByRole("button", { name: "Toggle dark/light" }).click();
  }
  await expect(html).toHaveAttribute("data-theme", theme);
  return page.evaluate(() => {
    const probe = document.createElement("span");
    document.body.append(probe);
    const resolveColor = (color: string) => {
      probe.style.color = color;
      return getComputedStyle(probe).color;
    };
    const opaquePanel = resolveColor("var(--global-background-color)");
    const translucentPanel = resolveColor(
      "color-mix(in srgb, var(--global-background-color) 90%, transparent)",
    );
    const colors = {
      accent: resolveColor("var(--global-accent-color)"),
      border: resolveColor("var(--global-border-color)"),
      disabledBackground: resolveColor("var(--global-disabled-color)"),
      disabledForeground: resolveColor("var(--global-body-color)"),
      foreground: resolveColor("var(--global-title-color)"),
      hoverBackground: resolveColor("var(--global-content-background-color)"),
      opaquePanel,
      translucentPanel,
      panelBackground: matchMedia("(prefers-reduced-transparency: reduce)")
        .matches
        ? opaquePanel
        : translucentPanel,
    };
    probe.remove();
    return colors;
  });
};

const openVideo = async (page: Page, baseURL: string | undefined) => {
  await page.route(
    (url) => url.origin !== new URL(baseURL!).origin,
    (route) => route.fulfill({ status: 204 }),
  );
  await page.goto("/ai-learnings-from-upgrading-my-blog/", {
    waitUntil: "domcontentloaded",
  });
  const video = page.getByLabel(videoLabel, { exact: true });
  await video.scrollIntoViewIfNeeded();
  const player = page.getByRole("group", { name: `${videoLabel} controls` });
  await expect(player).toBeVisible();
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement ? element.readyState : 0,
      ),
    )
    .toBeGreaterThanOrEqual(1);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await player.scrollIntoViewIfNeeded();
  return { video, player };
};

test("Seek tooltips follow the pointer", async ({ page, baseURL }) => {
  const { player } = await openVideo(page, baseURL);
  const progress = player.locator(".prose-video__progress");
  const bounds = await progress.boundingBox();
  const tooltip = page.getByRole("tooltip", { name: /^\d+:\d{2}$/ });
  for (const fraction of [0.25, 0.75]) {
    const x = Math.round(bounds!.x + bounds!.width * fraction);
    await page.mouse.move(x, bounds!.y + bounds!.height / 2);
    await expect(tooltip).toBeVisible();
    await expect
      .poll(async () => {
        const preview = await tooltip.boundingBox();
        return preview
          ? Math.abs(preview.x + preview.width / 2 - x)
          : Number.POSITIVE_INFINITY;
      })
      .toBeLessThan(1);
  }
});

test("Native tooltip titles are removed while video controls suppress tooltips", async ({
  page,
  baseURL,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLElement.prototype, "showPopover", {
      configurable: true,
      value: undefined,
    });
  });
  const { player } = await openVideo(page, baseURL);
  const speed = player.getByRole("button", { name: /^Playback speed:/ });
  await expect(speed).toHaveAttribute("title", "Playback speed");
  await speed.click();
  await expect(speed).not.toHaveAttribute("title");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await speed.click();
  await expect(speed).toHaveAttribute("title", "Playback speed");
});

test("Video disclosure animates its content when motion is enabled", async ({
  page,
  baseURL,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const { player } = await openVideo(page, baseURL);
  await page.addStyleTag({
    content:
      ".prose-video__disclosure::details-content { transition-duration: 1s, 1s !important; }",
  });
  const speed = player.getByRole("button", { name: /^Playback speed:/ });
  const disclosure = speed.locator("xpath=ancestor::details");
  const options = player.getByRole("group", { name: "Playback speed options" });

  await speed.focus();
  // Firefox reports "auto" for ::details-content. Sample the fieldset's travel
  // on animation frames so a slow automation round trip cannot miss the motion.
  const motion = await disclosure.evaluateHandle((element) => {
    const summary = element.querySelector("summary")!;
    const menu = element.querySelector("fieldset")!;
    const offset = () =>
      summary.getBoundingClientRect().top - menu.getBoundingClientRect().top;
    const closed = offset();
    const samples = { opening: false, closing: false, height: 0 };
    const sample = () => {
      const open = element.hasAttribute("open");
      samples.height = offset() - closed;
      if (
        samples.height > 0 &&
        samples.height < menu.getBoundingClientRect().height
      ) {
        samples[open ? "opening" : "closing"] = true;
      }
      if (open || samples.height > 0) {
        requestAnimationFrame(sample);
      }
    };
    element.addEventListener("toggle", () => requestAnimationFrame(sample), {
      once: true,
    });
    return samples;
  });
  await page.keyboard.press("Enter");
  await expect(disclosure).toHaveAttribute("open", "");
  await expect.poll(() => motion.evaluate((s) => s.opening)).toBe(true);
  await expect(options).toBeVisible();
  const contentHeight = await options.evaluate(
    (element) => element.getBoundingClientRect().height,
  );
  const revealedHeight = () => motion.evaluate((s) => s.height);
  await expect
    .poll(async () => Math.abs((await revealedHeight()) - contentHeight))
    .toBeLessThan(1);

  await page.keyboard.press("Escape");
  await expect(disclosure).not.toHaveAttribute("open");
  await expect(speed).toBeFocused();
  await expect.poll(() => motion.evaluate((s) => s.closing)).toBe(true);
  await expect.poll(revealedHeight).toBe(0);
  await expect(options).toBeHidden();
});

test("Video disclosure opens without animation when reduced motion is requested", async ({
  page,
  baseURL,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { player } = await openVideo(page, baseURL);
  const speed = player.getByRole("button", { name: /^Playback speed:/ });
  const disclosure = speed.locator("xpath=ancestor::details");
  await speed.click();
  await expect(
    player.getByRole("group", { name: "Playback speed options" }),
  ).toBeVisible();
  const duration = await disclosure.evaluate((element) =>
    CSS.supports("selector(details::details-content)")
      ? getComputedStyle(element, "::details-content").transitionDuration
      : "0s",
  );
  expect(
    duration.split(",").every((value) => Number.parseFloat(value) === 0),
  ).toBe(true);
});

test("Custom controls play, pause, seek, mute and change speed through a compact icon menu", async ({
  page,
  baseURL,
}) => {
  const { video, player } = await openVideo(page, baseURL);
  await expect(player).toHaveJSProperty("tagName", "FIELDSET");
  await expect(player.locator(":scope > legend")).toHaveText(
    `${videoLabel} controls`,
  );
  await expect(video).not.toHaveAttribute("controls");
  await player.getByRole("button", { name: "Play video", exact: true }).click();
  await expect(
    player.getByRole("button", { name: "Pause video", exact: true }),
  ).toBeVisible();
  await player
    .getByRole("button", { name: "Pause video", exact: true })
    .click();
  await expect
    .poll(() =>
      video.evaluate(
        (element) => element instanceof HTMLVideoElement && element.paused,
      ),
    )
    .toBe(true);

  const seek = player.getByRole("slider", { name: "Video position" });
  await expect(seek).toBeEnabled();
  await seek.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement ? element.currentTime : -1,
      ),
    )
    .toBeCloseTo(1, 0);
  const totalSeconds = await video.evaluate((element) =>
    element instanceof HTMLVideoElement ? Math.floor(element.duration) : 0,
  );
  await expect(seek).toHaveAttribute(
    "aria-valuetext",
    `0:01 of ${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`,
  );
  const progress = await player.locator(".prose-video__progress").boundingBox();
  await page.mouse.click(
    progress!.x + progress!.width / 2,
    progress!.y + progress!.height / 2,
  );
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement
          ? Math.abs(element.currentTime - element.duration / 2)
          : Infinity,
      ),
    )
    .toBeLessThanOrEqual(1);

  await player.getByRole("button", { name: "Mute video", exact: true }).click();
  await expect(
    player.getByRole("button", { name: "Unmute video", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const volume = player.getByRole("slider", { name: "Volume", exact: true });
  await volume.focus();
  await page.keyboard.press("End");
  await expect
    .poll(() =>
      video.evaluate(
        (element) =>
          element instanceof HTMLVideoElement &&
          !element.muted &&
          element.volume === 1,
      ),
    )
    .toBe(true);
  await expect(
    player.getByLabel("Video settings", { exact: true }),
  ).toHaveCount(0);
  const speedButton = player.getByLabel("Playback speed: Normal", {
    exact: true,
  });
  await expect(player.getByRole("combobox")).toHaveCount(0);
  await expect(
    player.getByRole("button", { name: "Use browser controls" }),
  ).toHaveCount(0);
  await speedButton.click();
  const options = player.getByRole("group", { name: "Playback speed options" });
  await expect(options).toHaveJSProperty("tagName", "FIELDSET");
  await expect(
    options.getByRole("button", { name: "Normal", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await options.getByRole("button", { name: "1.5×", exact: true }).click();
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement ? element.playbackRate : 0,
      ),
    )
    .toBe(1.5);
  await expect(options).toBeHidden();
  await expect(
    player.getByLabel("Playback speed: 1.5×", { exact: true }),
  ).toBeFocused();
  await expect(video).not.toHaveAttribute("controls");
  await expect(page.locator(".post__content iframe")).toHaveAttribute(
    "src",
    "https://www.youtube-nocookie.com/embed/PLMOVlZC4eU",
  );
});

test("Speed presets enhance keyboard navigation without changing selection", async ({
  page,
  baseURL,
}) => {
  const { video, player } = await openVideo(page, baseURL);
  await player.getByRole("button", { name: /^Playback speed:/ }).click();
  const options = player.getByRole("group", { name: "Playback speed options" });
  const normal = options.getByRole("button", { name: "Normal", exact: true });
  const next = options.getByRole("button", { name: "1.25×", exact: true });
  await normal.focus();
  const supportsFocusgroup = await page.evaluate(
    () => "focusGroup" in HTMLElement.prototype,
  );
  await expect(
    options.getByRole("toolbar", { name: "Playback speed presets" }),
  ).toHaveCount(Number(supportsFocusgroup));
  const navigationKey = ["Tab", "ArrowRight"][Number(supportsFocusgroup)];
  await page.keyboard.press(navigationKey!);
  await expect(next).toBeFocused();
  await expect(normal).toHaveAttribute("aria-pressed", "true");
  await expect(next).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Tab");
  expect(
    await options
      .locator(".prose-video__speed-presets")
      .evaluate((element) => element.contains(document.activeElement)),
  ).toBe(!supportsFocusgroup);
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(options).toBeHidden();
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement ? element.playbackRate : 0,
      ),
    )
    .toBe(1.25);
  await expect(
    player.getByRole("button", { name: "Playback speed: 1.25×" }),
  ).toBeFocused();
});

const addCaptionTrack = async (video: Locator) => {
  await video.evaluate((element) => {
    if (!(element instanceof HTMLVideoElement)) {
      throw new TypeError("Expected video.");
    }
    const track = element.addTextTrack("captions", "English", "en");
    track.addCue(new VTTCue(0, 10, "Test caption"));
    track.mode = "disabled";
  });
};

test("Themed video panels become opaque with reduced transparency and respect forced colours", async ({
  page,
  baseURL,
  browserName,
}) => {
  // eslint-disable-next-line playwright/no-skipped-test -- Only Chromium can emulate this media feature through CDP.
  test.skip(
    browserName !== "chromium",
    "Media feature emulation requires CDP.",
  );
  const cdp = await page.context().newCDPSession(page);
  const setMedia = async (transparency: string, forcedColors = "none") => {
    await cdp.send("Emulation.setEmulatedMedia", {
      features: [
        { name: "prefers-reduced-transparency", value: transparency },
        { name: "forced-colors", value: forcedColors },
      ],
    });
  };
  await setMedia("no-preference");
  const { video, player } = await openVideo(page, baseURL);
  const light = await setVideoTheme(page, "light");
  await addCaptionTrack(video);
  const playback = player.locator(".prose-video__playback");
  const utilities = player.locator(".prose-video__utilities");
  const seekTrack = player.locator(".prose-video__progress");
  const speed = player.getByRole("button", { name: /^Playback speed:/ });
  const captions = player.getByRole("button", { name: /^Captions:/ });
  const speedMenu = player.getByRole("group", {
    name: "Playback speed options",
  });
  const captionMenu = player.getByRole("group", { name: "Caption language" });

  await speed.click();
  for (const surface of [playback, utilities, speedMenu]) {
    await expect(surface).toHaveCSS("background-color", light.translucentPanel);
    await expect(surface).toHaveCSS("color", light.foreground);
  }
  await expect(seekTrack).toHaveCSS("background-color", light.translucentPanel);
  await setMedia("reduce");
  expect(
    await page.evaluate(
      () => matchMedia("(prefers-reduced-transparency: reduce)").matches,
    ),
  ).toBe(true);
  for (const surface of [playback, utilities, speedMenu]) {
    await expect(surface).toHaveCSS("background-color", light.opaquePanel);
    await expect(surface).toHaveCSS("color", light.foreground);
  }
  await captions.focus();
  await page.keyboard.press("Enter");
  await expect(captionMenu).toBeVisible();
  await expect(captionMenu).toHaveCSS("background-color", light.opaquePanel);
  await page.keyboard.press("Escape");
  await expect(captions).toBeFocused();
  await expect(captions).toHaveCSS("outline-style", "solid");

  await video.evaluate((element) => {
    if (!(element instanceof HTMLVideoElement)) {
      throw new TypeError("Expected video.");
    }
    element.play = () =>
      Promise.reject(new DOMException("Denied", "NotAllowedError"));
  });
  await player.getByRole("button", { name: "Play video", exact: true }).click();
  const status = page
    .getByRole("status")
    .filter({ hasText: "Playback could not start" });
  await expect(status).toBeVisible();
  await expect(status).toHaveCSS("background-color", light.opaquePanel);
  await expect(status).toHaveCSS("color", light.foreground);

  const dark = await setVideoTheme(page, "dark");
  await expect(playback).toHaveCSS("background-color", dark.opaquePanel);
  await expect(seekTrack).toHaveCSS("background-color", dark.opaquePanel);
  await expect(status).toHaveCSS("background-color", dark.opaquePanel);
  await expect(status).toHaveCSS("color", dark.foreground);
  await setMedia("no-preference");
  await expect(playback).toHaveCSS("background-color", dark.translucentPanel);
  await expect(status).toHaveCSS("background-color", dark.translucentPanel);

  await setMedia("reduce", "active");
  await speed.focus();
  await page.keyboard.press("Enter");
  const systemColors = await page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.color = "CanvasText";
    probe.style.backgroundColor = "Canvas";
    document.body.append(probe);
    const style = getComputedStyle(probe);
    const colors = { color: style.color, background: style.backgroundColor };
    probe.remove();
    return colors;
  });
  for (const surface of [playback, utilities, speedMenu, status]) {
    await expect(surface).toHaveCSS(
      "background-color",
      systemColors.background,
    );
    await expect(surface).toHaveCSS("color", systemColors.color);
  }
  await expect(seekTrack).toHaveCSS(
    "background-color",
    systemColors.background,
  );
  await expect(speedMenu).toBeVisible();
  await expect(speed).toHaveCSS("outline-style", "solid");
  await cdp.detach();
});

test("Caption controls appear only for real text tracks and toggle their showing state", async ({
  page,
  baseURL,
}) => {
  const { video, player } = await openVideo(page, baseURL);
  await expect(player.getByRole("button", { name: /^Captions:/ })).toHaveCount(
    0,
  );
  await addCaptionTrack(video);
  const captions = player.getByRole("button", { name: /^Captions:/ });
  await expect(captions).toBeVisible();
  await captions.click();
  const languages = player.getByRole("group", { name: "Caption language" });
  await expect(languages).toHaveJSProperty("tagName", "FIELDSET");
  const speed = player.getByRole("button", { name: /^Playback speed:/ });
  const speedOptions = player.getByRole("group", {
    name: "Playback speed options",
  });
  await speed.focus();
  await page.keyboard.press("Enter");
  await expect(speedOptions).toBeVisible();
  await expect(languages).toBeHidden();
  await captions.focus();
  await page.keyboard.press("Enter");
  await expect(languages).toBeVisible();
  await expect(speedOptions).toBeHidden();
  await languages.getByRole("button", { name: "English", exact: true }).click();
  await expect(captions).toHaveAttribute("aria-label", "Captions: English");
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement
          ? element.textTracks[0]?.mode
          : undefined,
      ),
    )
    .toBe("showing");
  await expect(languages).toBeHidden();
  await expect(captions).toBeFocused();
  await captions.click();
  await expect(
    languages.getByRole("button", { name: "English", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await languages.getByRole("button", { name: "Off", exact: true }).click();
  await expect(captions).toHaveAttribute("aria-label", "Captions: off");
});

test("Video menus fit with mobile browser toolbars visible", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 640, height: 225 });
  const { video, player } = await openVideo(page, baseURL);
  await video.evaluate((element) => {
    if (!(element instanceof HTMLVideoElement)) {
      throw new TypeError("Expected video.");
    }
    for (let index = 1; index <= 6; index++) {
      element.addTextTrack("captions", `Language ${index}`).mode = "disabled";
    }
  });
  await page.evaluate(() => {
    // Playwright does not show mobile browser chrome. Resolve legacy menu
    // lengths against a 320px large viewport, keeping the visible viewport 225px tall.
    for (const sheet of document.styleSheets) {
      if (sheet.href && new URL(sheet.href).origin !== location.origin) {
        continue;
      }
      for (const rule of sheet.cssRules) {
        if (
          rule instanceof CSSStyleRule &&
          rule.selectorText.includes(".prose-video__menu")
        ) {
          const cap = rule.style.maxBlockSize;
          const simulated = cap.replaceAll(
            /\b(\d+)vh\b/g,
            (_, percentage: string) => `${(Number(percentage) * 320) / 100}px`,
          );
          if (simulated !== cap) {
            rule.style.maxBlockSize = simulated;
          }
        }
      }
    }
  });
  await player.evaluate((element) => {
    window.scrollBy({
      top: element.getBoundingClientRect().bottom - (innerHeight - 8),
      behavior: "instant",
    });
  });

  const speed = player.getByRole("button", { name: /^Playback speed:/ });
  await speed.click();
  const options = player.getByRole("group", { name: "Playback speed options" });
  await expect.soft(options).toBeInViewport({ ratio: 1 });
  await options.getByRole("button", { name: "2×", exact: true }).click();
  await expect(speed).toHaveAttribute("aria-label", "Playback speed: 2×");

  const captions = player.getByRole("button", { name: /^Captions:/ });
  await captions.click();
  const languages = player.getByRole("group", { name: "Caption language" });
  await expect.soft(languages).toBeInViewport({ ratio: 1 });
  await languages
    .getByRole("button", { name: "Language 6", exact: true })
    .click();
  await expect(captions).toHaveAttribute("aria-label", "Captions: Language 6");
});

test("The last video menu activated in the same task stays open", async ({
  page,
  baseURL,
}) => {
  const { video, player } = await openVideo(page, baseURL);
  await addCaptionTrack(video);
  const captions = player.getByRole("button", { name: /^Captions:/ });
  const speed = player.getByRole("button", { name: /^Playback speed:/ });
  const languages = player.getByRole("group", { name: "Caption language" });
  const speedOptions = player.getByRole("group", {
    name: "Playback speed options",
  });
  await expect(captions).toBeVisible();
  await expect(speed).toBeVisible();

  await player.evaluate(async (element) => {
    const captionsSummary = element.querySelector<HTMLElement>(
      'summary[aria-label^="Captions:"]',
    );
    const speedSummary = element.querySelector<HTMLElement>(
      'summary[aria-label^="Playback speed:"]',
    );
    const captionsMenu = captionsSummary?.closest("details");
    const speedMenu = speedSummary?.closest("details");
    if (!captionsSummary || !speedSummary || !captionsMenu || !speedMenu) {
      throw new Error("Expected both video disclosures.");
    }

    // Both native activations must happen before the browser delivers either toggle.
    const toggles = [captionsMenu, speedMenu].map(
      (menu) =>
        new Promise<void>((resolve) => {
          menu.addEventListener(
            "toggle",
            () => {
              resolve();
            },
            { once: true },
          );
        }),
    );
    captionsSummary.click();
    speedSummary.click();
    await Promise.all(toggles);
  });
  await expect(speedOptions).toBeVisible();
  await expect(languages).toBeHidden();

  await speed.evaluate(async (summary) => {
    const menu = summary.closest("details");
    if (!(summary instanceof HTMLElement) || !menu) {
      throw new Error("Expected playback speed disclosure.");
    }
    const toggle = new Promise<void>((resolve) => {
      menu.addEventListener(
        "toggle",
        () => {
          resolve();
        },
        { once: true },
      );
    });
    summary.click();
    summary.click();
    await toggle;
  });
  await expect(speedOptions).toBeVisible();
  await expect(languages).toBeHidden();
});

test("Playback speed popup supports slider, step buttons and quick presets", async ({
  page,
  baseURL,
}) => {
  const { video, player } = await openVideo(page, baseURL);
  const colors = await setVideoTheme(page, "light");
  await player.getByRole("button", { name: /^Playback speed:/ }).click();
  const options = player.getByRole("group", { name: "Playback speed options" });
  const rate = options.getByLabel("Current playback speed");
  const increase = options.getByRole("button", {
    name: "Increase playback speed",
  });
  const decrease = options.getByRole("button", {
    name: "Decrease playback speed",
  });
  const title = options.locator(".prose-video__menu-title");
  await expect(title).toBeVisible();
  await expect(title).toHaveText("Playback Speed");
  const titleBounds = await title.boundingBox();
  const rateBounds = await rate.boundingBox();
  expect(titleBounds!.y + titleBounds!.height).toBeLessThan(rateBounds!.y);
  await expect(options).toHaveCSS("border-top-width", "0px");
  const slider = options.getByRole("slider", {
    name: "Playback speed",
    exact: true,
  });
  const adjustBounds = await options
    .locator(".prose-video__speed-adjust")
    .boundingBox();
  expect(adjustBounds!.y - (rateBounds!.y + rateBounds!.height)).toBeCloseTo(
    4,
    3,
  );
  await expect(rate).toHaveText("1.00×");
  await options
    .getByRole("button", { name: "Increase playback speed" })
    .click();
  await expect(rate).toHaveText("1.25×");
  await options
    .getByRole("button", { name: "Decrease playback speed" })
    .click();
  await expect(rate).toHaveText("1.00×");
  await slider.focus();
  await page.keyboard.press("End");
  await expect(rate).toHaveText("3.00×");
  await expect(increase).toBeDisabled();
  await expect(increase).toBeVisible();
  await expect(increase).toHaveCSS("color", colors.disabledForeground);
  await expect(increase).toHaveCSS(
    "background-color",
    colors.disabledBackground,
  );
  await expect(increase).toHaveCSS("opacity", "1");
  await page.keyboard.press("Home");
  await expect(rate).toHaveText("0.50×");
  await expect(decrease).toBeDisabled();
  await expect(decrease).toBeVisible();
  await expect(decrease).toHaveCSS("color", colors.disabledForeground);
  await expect(decrease).toHaveCSS(
    "background-color",
    colors.disabledBackground,
  );
  await expect(decrease).toHaveCSS("opacity", "1");
  await page.keyboard.press("ArrowRight");
  await expect(rate).toHaveText("0.75×");
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement ? element.playbackRate : 0,
      ),
    )
    .toBe(0.75);
  await expect(options).not.toContainText("0.75× speed");
  await options.getByRole("button", { name: "2.5×", exact: true }).click();
  await expect(options).toBeHidden();
  await expect(
    player.getByRole("button", { name: /^Playback speed:/ }),
  ).toBeFocused();
  await player.getByRole("button", { name: /^Playback speed:/ }).click();
  await expect(
    options.getByRole("button", { name: "2.5×", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(rate).toHaveText("2.50×");
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement ? element.playbackRate : 0,
      ),
    )
    .toBe(2.5);
  await options.getByRole("button", { name: "1.5×", exact: true }).click();
  await player.getByRole("button", { name: /^Playback speed:/ }).click();
  const selectedPreset = options.getByRole("button", {
    name: "1.5×",
    exact: true,
  });
  const normalPreset = options.getByRole("button", {
    name: "Normal",
    exact: true,
  });
  await expect(selectedPreset).toHaveAttribute("aria-pressed", "true");
  await expect(rate).toHaveText("1.50×");
  await expect(selectedPreset).toHaveCSS("box-shadow", "none");
  await expect(selectedPreset).toHaveCSS(
    "font-weight",
    await normalPreset.evaluate(
      (element) => getComputedStyle(element).fontWeight,
    ),
  );
  await page.emulateMedia({ forcedColors: "active" });
  await expect(selectedPreset).toHaveCSS(
    "border-bottom-width",
    await normalPreset.evaluate(
      (element) => getComputedStyle(element).borderBottomWidth,
    ),
  );
  await selectedPreset.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(selectedPreset).toBeFocused();
  await expect(selectedPreset).toHaveCSS("outline-style", "solid");
  const roundedPreset = options.getByRole("button", {
    name: "1.25×",
    exact: true,
  });
  await expect(roundedPreset).toHaveText("1.3");
  await roundedPreset.click();
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement ? element.playbackRate : 0,
      ),
    )
    .toBe(1.25);
});

test("Toolbar actions use shared tooltips instead of native titles", async ({
  page,
  baseURL,
}) => {
  const { player } = await openVideo(page, baseURL);
  await expect(player.locator("[title]")).toHaveCount(0);
  const play = player.getByRole("button", { name: "Play video", exact: true });
  await play.hover();
  await expect(page.getByRole("tooltip")).toHaveText("Play");
  await expect(play).toHaveAccessibleDescription("Play");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  const speed = player.getByRole("button", { name: /^Playback speed:/ });
  await speed.hover();
  await expect(page.getByRole("tooltip")).toHaveText("Playback speed");
  await speed.click();
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await expect(
    player.getByRole("group", { name: "Playback speed options" }),
  ).toBeVisible();
});

test("Volume tooltip follows the range value on hover, keyboard focus and fullscreen", async ({
  page,
  baseURL,
}) => {
  const { player } = await openVideo(page, baseURL);
  const volume = player.getByRole("slider", { name: "Volume", exact: true });
  const tooltip = page.getByRole("tooltip", { name: /^Volume:/ });
  await volume.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(volume).toBeFocused();
  await page.keyboard.press("Home");
  await expect(tooltip).toHaveText("Volume: 0%");
  await page.keyboard.press("ArrowRight");
  await expect(tooltip).toHaveText("Volume: 1%");
  await expect(volume).toHaveAttribute("aria-valuetext", "1 percent");
  await page.keyboard.press("Escape");
  await expect(tooltip).toHaveCount(0);
  await expect(volume).toBeFocused();
  await page.keyboard.press("Tab");
  await volume.hover();
  await expect(tooltip).toHaveText("Volume: 1%");
  await page.keyboard.press("Escape");
  const fullscreen = player.getByRole("button", {
    name: "Enter fullscreen",
    exact: true,
  });
  await fullscreen.click();
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement?.className))
    .toContain("prose-video");
  await volume.hover();
  await expect(tooltip).toHaveText("Volume: 1%");
  await expect(tooltip).toBeVisible();
  await player
    .getByRole("button", { name: "Exit fullscreen", exact: true })
    .click();
});

test("Volume tooltip stays visible while dragging the slider", async ({
  page,
  baseURL,
}) => {
  const { player } = await openVideo(page, baseURL);
  const volume = player.getByRole("slider", { name: "Volume", exact: true });
  const tooltip = page.getByRole("tooltip", { name: /^Volume:/ });
  const bounds = (await volume.boundingBox())!;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(bounds.x + 8, y);
  await page.mouse.down();
  await expect(tooltip).toBeVisible();
  await page.mouse.move(bounds.x + bounds.width / 2, y, { steps: 5 });
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toHaveText(`Volume: ${await volume.inputValue()}%`);
  await page.mouse.move(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height + 60,
    { steps: 5 },
  );
  await expect(tooltip).toBeVisible();
  // Firefox drops a range drag's release over the video, so release on the slider.
  await page.mouse.move(bounds.x + bounds.width / 2, y, { steps: 5 });
  await page.mouse.up();
  await expect(tooltip).toBeVisible();
  await page.mouse.move(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height + 60,
  );
  await expect(tooltip).toHaveCount(0);
});

test("Seek hover thickens the track and previews pointer time without seeking", async ({
  page,
  baseURL,
}) => {
  const { video, player } = await openVideo(page, baseURL);
  const seek = player.getByRole("slider", {
    name: "Video position",
    exact: true,
  });
  const progress = player.locator(".prose-video__progress");
  const tooltip = page.getByRole("tooltip", { name: /^\d+:\d{2}$/ });
  const media = await video.evaluate((element) => {
    if (!(element instanceof HTMLVideoElement)) {
      throw new TypeError("Expected video.");
    }
    return { time: element.currentTime, duration: element.duration };
  });
  const bounds = await progress.boundingBox();
  for (const fraction of [0.25, 0.75]) {
    // Firefox rounds synthetic pointer coordinates to whole CSS pixels.
    const x = Math.round(bounds!.x + bounds!.width * fraction);
    await page.mouse.move(x, bounds!.y + bounds!.height / 2);
    await expect(progress).toHaveCSS("height", "6px");
    const time = Math.min(
      media.duration,
      Math.round(media.duration * fraction),
    );
    const expected = `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, "0")}`;
    await expect(tooltip).toHaveText(expected);
    await expect
      .poll(async () => {
        const preview = await tooltip.boundingBox();
        return preview
          ? Math.abs(preview.x + preview.width / 2 - x)
          : Number.POSITIVE_INFINITY;
      })
      .toBeLessThan(1);
    await expect
      .poll(() =>
        video.evaluate((element) =>
          element instanceof HTMLVideoElement
            ? element.currentTime
            : Number.NaN,
        ),
      )
      .toBe(media.time);
  }
  await page.mouse.move(0, 0);
  await expect(tooltip).toHaveCount(0);
  await expect(progress).toHaveCSS("height", "4px");
  await seek.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(seek).toBeFocused();
  await expect(progress).toHaveCSS("height", "6px");
  await page.keyboard.press("Home");
  await expect(tooltip).toHaveText("0:00");
  await page.keyboard.press("Escape");
  await expect(tooltip).toHaveCount(0);
  await expect(seek).toBeFocused();
  await seek.blur();
  await video.evaluate(async (element) => {
    if (!(element instanceof HTMLVideoElement)) {
      throw new TypeError("Expected video.");
    }
    element.muted = true;
    await element.play();
  });
  await seek.hover();
  await expect(tooltip).toBeVisible();
  await expect(player).toHaveCSS("opacity", "0", { timeout: 6000 });
  await expect(tooltip).toHaveCount(0);
});

test("Failed playback stays paused and exposes an actionable message", async ({
  page,
  baseURL,
}) => {
  const { video, player } = await openVideo(page, baseURL);
  await video.evaluate((element) => {
    if (!(element instanceof HTMLVideoElement)) {
      throw new TypeError("Expected video.");
    }
    element.play = () =>
      Promise.reject(new DOMException("Denied", "NotAllowedError"));
  });
  await player.getByRole("button", { name: "Play video", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Playback could not start" }),
  ).toBeVisible();
  await expect(
    player.getByRole("button", { name: "Play video", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      video.evaluate(
        (element) => element instanceof HTMLVideoElement && element.paused,
      ),
    )
    .toBe(true);
});

test("Media errors retain controls and a direct source escape", async ({
  page,
  baseURL,
}) => {
  const { video, player } = await openVideo(page, baseURL);
  await page.route("**/broken-video.mp4", (route) =>
    route.fulfill({ status: 404 }),
  );
  await video.evaluate((element) => {
    if (!(element instanceof HTMLVideoElement)) {
      throw new TypeError("Expected video.");
    }
    element.src = "/broken-video.mp4";
    element.load();
  });
  await expect(
    page.getByRole("status").filter({ hasText: "could not be loaded" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open video file" }),
  ).toHaveAttribute("href", /\/broken-video\.mp4$/);
  await expect(
    player.getByRole("slider", { name: "Video position" }),
  ).toBeDisabled();
  await expect(
    player.getByRole("button", { name: "Play video", exact: true }),
  ).toBeVisible();
});

for (const width of [1280, 375, 320]) {
  test(`Full-width controls remain contained with large touch targets at ${width}px in both themes and forced colours`, async ({
    page,
    baseURL,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const { video, player } = await openVideo(page, baseURL);
    await video.evaluate((element) => {
      if (!(element instanceof HTMLVideoElement)) {
        throw new TypeError("Expected video.");
      }
      element.addTextTrack(
        "captions",
        "English captions with a long language label",
        "en",
      ).mode = "disabled";
    });
    await expect(
      player.getByRole("button", { name: /^Captions:/ }),
    ).toBeVisible();
    await expect(player.locator(".prose-video__progress")).toHaveCSS(
      "height",
      "4px",
    );
    const readMenuLayout = (element: Element) => {
      const menu = element.getBoundingClientRect();
      const track = element
        .closest(".prose-video")!
        .querySelector(".prose-video__progress")!
        .getBoundingClientRect();
      return {
        x: menu.x,
        width: menu.width,
        trackGap: track.top - menu.bottom,
      };
    };
    for (const theme of ["light", "dark"]) {
      const colors = await setVideoTheme(page, theme);
      await expect(
        player.getByRole("slider", { name: "Video position" }),
      ).toHaveCSS("accent-color", colors.accent);
      const layout = await player.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        const mediaBounds = element
          .closest(".prose-video")!
          .getBoundingClientRect();
        const postBounds = element.closest(".post")!.getBoundingClientRect();
        const videoBounds = element
          .closest(".prose-video")!
          .querySelector("video")!
          .getBoundingClientRect();
        const playbackBounds = element
          .querySelector(".prose-video__playback button")!
          .getBoundingClientRect();
        const utilityBounds = element
          .querySelector(".prose-video__utilities")!
          .getBoundingClientRect();
        const progressBounds = element
          .querySelector(".prose-video__progress")!
          .getBoundingClientRect();
        const volumeInput = element.querySelector(".prose-video__volume input");
        const volumeBounds = volumeInput?.getBoundingClientRect();
        const muteBounds = volumeInput
          ?.closest("label")
          ?.previousElementSibling?.getBoundingClientRect();
        const buttons = Array.from(
          element.querySelectorAll("button, summary"),
        ).filter((button) => button.getBoundingClientRect().height > 0);
        return {
          left: bounds.left,
          right: bounds.right,
          overflow: element.scrollWidth > element.clientWidth,
          height: bounds.height,
          fullBleedOffsets: [
            mediaBounds.left - postBounds.left,
            postBounds.right - mediaBounds.right,
          ],
          mediaOffsets: [
            videoBounds.left - mediaBounds.left,
            mediaBounds.right - videoBounds.right,
          ],
          volumeGap:
            volumeBounds?.width && muteBounds
              ? volumeBounds.left - muteBounds.right
              : null,
          controlSpacing: [
            playbackBounds.left - mediaBounds.left,
            mediaBounds.right - utilityBounds.right,
            mediaBounds.bottom - playbackBounds.bottom,
            mediaBounds.bottom - utilityBounds.bottom,
            playbackBounds.top - progressBounds.bottom,
            utilityBounds.top - progressBounds.bottom,
          ],
          seekGap:
            element.querySelector(".prose-video__row")!.getBoundingClientRect()
              .top -
            element
              .querySelector(".prose-video__progress")!
              .getBoundingClientRect().bottom,
          seekHitAreaBottom: element
            .querySelector(".prose-video__seek input")!
            .getBoundingClientRect().bottom,
          rowTop: element
            .querySelector(".prose-video__row")!
            .getBoundingClientRect().top,
          timeSpacing: Number.parseFloat(
            getComputedStyle(element.querySelector(".prose-video__time")!)
              .paddingInlineStart,
          ),
          timeEndSpacing: Number.parseFloat(
            getComputedStyle(element.querySelector(".prose-video__time")!)
              .paddingInlineEnd,
          ),
          rowBackground: getComputedStyle(
            element.querySelector(".prose-video__row")!,
          ).backgroundColor,
          overlayBackground: getComputedStyle(element).backgroundColor,
          overlayImage: getComputedStyle(element).backgroundImage,
          groupBackgrounds: [
            ".prose-video__playback",
            ".prose-video__utilities",
          ].map(
            (selector) =>
              getComputedStyle(element.querySelector(selector)!)
                .backgroundColor,
          ),
          gaps: [
            ".prose-video__playback",
            ".prose-video__utilities",
            ".prose-video__speed-adjust",
            ".prose-video__speed-presets",
          ].map(
            (selector) =>
              getComputedStyle(element.querySelector(selector)!).columnGap,
          ),
          targets: buttons.every((button) => {
            const box = button.getBoundingClientRect();
            return box.width >= 44 && box.height >= 44;
          }),
          toolbarFaces: Array.from(
            element.querySelectorAll(".prose-video__button"),
            (button) => {
              const target = button.getBoundingClientRect();
              const icon = button
                .querySelector(".icon")!
                .getBoundingClientRect();
              const style = getComputedStyle(button);
              return {
                target: [target.width, target.height],
                icon: [icon.width, icon.height],
                padding: [
                  style.paddingBlockStart,
                  style.paddingBlockEnd,
                  style.paddingInlineStart,
                  style.paddingInlineEnd,
                ],
                backgroundClip: style.backgroundClip,
              };
            },
          ),
        };
      });
      expect(layout.left).toBeGreaterThanOrEqual(0);
      expect(layout.right).toBeLessThanOrEqual(width);
      expect(layout.overflow).toBe(false);
      expect(layout.targets).toBe(true);
      for (const offset of layout.fullBleedOffsets) {
        // Fluid padding and card edges can round to different subpixels.
        expect(Math.abs(offset)).toBeLessThan(1);
      }
      for (const offset of layout.mediaOffsets) {
        expect(offset).toBeCloseTo(0, 3);
      }
      for (const face of layout.toolbarFaces) {
        for (const dimension of face.target) {
          expect(dimension).toBeCloseTo(44, 3);
        }
        for (const dimension of face.icon) {
          expect(dimension).toBeCloseTo(20, 3);
        }
        expect(face.padding).toEqual(["4px", "4px", "4px", "4px"]);
        expect(face.backgroundClip).toBe("content-box");
      }
      expect(layout.height).toBeLessThanOrEqual(64);
      for (const spacing of layout.controlSpacing) {
        expect(spacing).toBeCloseTo(8, 3);
      }
      expect(layout.seekGap).toBeCloseTo(8, 3);
      expect(layout.seekHitAreaBottom).toBeLessThanOrEqual(layout.rowTop);
      expect(layout.timeSpacing).toBe(width > 600 ? 12 : width > 340 ? 8 : 4);
      expect(layout.timeEndSpacing).toBe(width > 600 ? 16 : 8);
      expect(layout.gaps).toEqual(
        width <= 340
          ? ["0px", "0px", "0px", "0px"]
          : ["3px", "3px", "6px", "6px"],
      );
      expect(layout.volumeGap).toEqual(
        width > 600 ? expect.closeTo(3, 3) : null,
      );
      expect(layout.rowBackground).toBe("rgba(0, 0, 0, 0)");
      expect(layout.overlayBackground).toBe("rgba(0, 0, 0, 0)");
      expect(layout.overlayImage).toBe("none");
      expect(layout.groupBackgrounds).toEqual([
        colors.panelBackground,
        colors.panelBackground,
      ]);
      const captions = player.getByRole("button", { name: /^Captions:/ });
      await captions.click();
      await expect(captions).toHaveCSS("color", colors.accent);
      await expect(captions).toHaveCSS(
        "background-color",
        colors.hoverBackground,
      );
      const languages = player.getByRole("group", { name: "Caption language" });
      await expect(languages).toBeVisible();
      const captionsOff = languages.getByRole("button", {
        name: "Off",
        exact: true,
      });
      await captionsOff.hover();
      await expect(captionsOff).toHaveCSS("color", colors.accent);
      await expect(captionsOff).toHaveCSS(
        "background-color",
        colors.hoverBackground,
      );
      const menu = await languages.evaluate(readMenuLayout);
      expect(menu.trackGap).toBeCloseTo(8, 3);
      expect(menu.x).toBeGreaterThanOrEqual(0);
      expect(menu.x + menu.width).toBeLessThanOrEqual(width);
      await page.keyboard.press("Escape");
      await expect(languages).toBeHidden();
      await player.getByRole("button", { name: /^Playback speed:/ }).click();
      const speeds = player.getByRole("group", {
        name: "Playback speed options",
      });
      await expect(speeds).toBeVisible();
      const speedMenu = await speeds.evaluate(readMenuLayout);
      expect(speedMenu.trackGap).toBeCloseTo(8, 3);
      expect(speedMenu.x).toBeGreaterThanOrEqual(0);
      expect(speedMenu.x + speedMenu.width).toBeLessThanOrEqual(width);
      expect(speedMenu.width).toBeCloseTo(
        Math.min(314, layout.right - layout.left - 16),
        3,
      );
      const presets = speeds.locator(".prose-video__speed-presets button");
      await expect(presets).toHaveCount(6);
      const buttons = await speeds.evaluate((element) => {
        const measure = (selector: string) =>
          Array.from(element.querySelectorAll(selector), (button) => {
            const { x, width, height } = button.getBoundingClientRect();
            return {
              x,
              width,
              height,
              radius: getComputedStyle(button).borderRadius,
            };
          });
        return {
          presets: measure(".prose-video__speed-presets button"),
          steps: measure(".prose-video__speed-adjust button"),
        };
      });
      expect(buttons.steps).toHaveLength(2);
      for (const button of [...buttons.presets, ...buttons.steps]) {
        expect(button.width).toBeCloseTo(44, 3);
        expect(button.height).toBeCloseTo(44, 3);
        expect(button.radius).toBe("50%");
        expect(button.x).toBeGreaterThanOrEqual(speedMenu.x);
        expect(button.x + button.width).toBeLessThanOrEqual(
          speedMenu.x + speedMenu.width,
        );
      }
      expect(buttons.steps[0]!.x).toBeCloseTo(buttons.presets[0]!.x, 3);
      expect(buttons.steps[1]!.x).toBeCloseTo(
        buttons.presets[width <= 340 ? 2 : 5]!.x,
        3,
      );
      const fasterPreset = presets.filter({ hasText: "2.5" });
      await fasterPreset.hover();
      await expect(fasterPreset).toHaveCSS("color", colors.accent);
      await expect(fasterPreset).toHaveCSS(
        "background-color",
        colors.hoverBackground,
      );
      await page.keyboard.press("Escape");
      await expect(speeds).toBeHidden();
      const play = player.getByRole("button", {
        name: "Play video",
        exact: true,
      });
      await page.mouse.move(0, 0);
      await expect(play).toHaveCSS("color", colors.foreground);
      await expect(play).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await play.hover();
      await expect(play).toHaveCSS("border-radius", "50%");
      await expect(play).toHaveCSS("color", colors.accent);
      await expect(play).toHaveCSS("background-color", colors.hoverBackground);
      const hoverContrast = await play.evaluate((element) => {
        const luminance = (colour: string) => {
          const channels = colour
            .match(/[\d.]+/g)!
            .slice(0, 3)
            .map(Number);
          const linear = channels.map((channel) => {
            const value = channel / 255;
            return value <= 0.04045
              ? value / 12.92
              : ((value + 0.055) / 1.055) ** 2.4;
          });
          return (
            linear[0]! * 0.2126 + linear[1]! * 0.7152 + linear[2]! * 0.0722
          );
        };
        const style = getComputedStyle(element);
        const foreground = luminance(style.color);
        const background = luminance(style.backgroundColor);
        return (
          (Math.max(foreground, background) + 0.05) /
          (Math.min(foreground, background) + 0.05)
        );
      });
      expect(hoverContrast).toBeGreaterThanOrEqual(4.5);
      await page.mouse.move(0, 0);
      await play.focus();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(play).toBeFocused();
      await expect(play).toHaveCSS("color", colors.accent);
      await expect(play).toHaveCSS("background-color", colors.hoverBackground);
      await expect(play).toHaveCSS("outline-color", colors.accent);
      await expect(play).toHaveCSS("outline-offset", "3px");
      await page.keyboard.press("Tab");
    }
    await page.emulateMedia({ forcedColors: "active" });
    const play = player.getByRole("button", {
      name: "Play video",
      exact: true,
    });
    await play.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(play).toBeFocused();
    await expect(play).toHaveCSS("border-top-style", "solid");
    await expect(play).toHaveCSS("outline-style", "solid");
  });
}

const expectSliderThumb = async (
  slider: Locator,
  pseudo: string,
  expectedShape: string,
) => {
  const shape = await slider.evaluate((input, selector) => {
    const style = getComputedStyle(input, selector);
    return style.length ? style.getPropertyValue("corner-shape") : null;
  }, pseudo);
  if (shape !== null) {
    expect(shape).toBe(expectedShape);
    return;
  }

  // WebKit returns an empty style declaration for native slider thumbs.
  // Check the actual paint against both shapes instead.
  const painted = await slider.screenshot({ animations: "disabled" });
  const withShape = (corner: string) =>
    slider.screenshot({
      animations: "disabled",
      style: `.prose-video input[type="range"]${pseudo} { corner-shape: ${corner} !important; }`,
    });
  expect(painted.equals(await withShape("squircle"))).toBe(true);
  expect(painted.equals(await withShape("round"))).toBe(!expectedShape);
};

test("Video controls use squircle panels, buttons and sliders", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const { player } = await openVideo(page, baseURL);
  await player.getByRole("button", { name: /^Playback speed:/ }).click();
  await expect(
    player.getByRole("group", { name: "Playback speed options" }),
  ).toBeVisible();
  const shapes = await player.evaluate((element) => {
    const probe = document.createElement("div");
    probe.style.setProperty("corner-shape", "squircle");
    probe.style.borderRadius = "var(--global-border-radius-2)";
    element.append(probe);
    const expected = {
      shape: getComputedStyle(probe).getPropertyValue("corner-shape"),
      radius: getComputedStyle(probe).borderTopLeftRadius,
    };
    probe.remove();
    const read = (selector: string) => {
      const style = getComputedStyle(
        element.closest(".prose-video")!.querySelector(selector)!,
      );
      return {
        shape: style.getPropertyValue("corner-shape"),
        radius: style.borderTopLeftRadius,
      };
    };
    const thumb = CSS.supports("selector(::-webkit-slider-thumb)")
      ? "::-webkit-slider-thumb"
      : "::-moz-range-thumb";
    return {
      expected,
      panels: [
        read(".prose-video__playback"),
        read(".prose-video__utilities"),
        read(".prose-video__menu--speed"),
      ],
      rounded: [
        read(".prose-video__button.button--icon"),
        read(".prose-video__speed-preset"),
        read(".prose-video__speed-step"),
        read(".prose-video__progress"),
      ],
      sliders: [
        getComputedStyle(element.querySelector(".prose-video__volume input")!)
          .appearance,
        getComputedStyle(
          element.querySelector(".prose-video__speed-label input")!,
        ).appearance,
      ],
      thumb,
    };
  });
  for (const panel of shapes.panels) {
    expect(panel).toEqual(shapes.expected);
  }
  for (const control of shapes.rounded) {
    expect(control.shape).toBe(shapes.expected.shape);
  }
  expect(shapes.sliders).toEqual(["none", "none"]);
  for (const selector of [
    ".prose-video__volume input",
    ".prose-video__speed-label input",
    ".prose-video__seek-input",
  ]) {
    await expectSliderThumb(
      player.locator(selector),
      shapes.thumb,
      shapes.expected.shape,
    );
  }
});

test("Range sliders show only the focus outline, without the global input shadow", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const { player } = await openVideo(page, baseURL);
  const volume = player.locator(".prose-video__volume input");
  const speedButton = player.getByRole("button", { name: /^Playback speed:/ });
  const speed = player.locator(".prose-video__speed-label input");
  const seek = player.getByRole("slider", {
    name: "Video position",
    exact: true,
  });
  const readFocus = (element: Element) => {
    const style = getComputedStyle(element);
    return {
      focused: document.activeElement === element,
      focusVisible: element.matches(":focus-visible"),
      shadow: style.boxShadow,
      outline: style.outlineStyle,
    };
  };
  const expectFocusWithoutShadow = async (range: Locator) => {
    await range.click();
    const pointer = await range.evaluate(readFocus);
    expect(pointer.focused).toBe(true);
    expect(pointer.shadow).toBe("none");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const keyboard = await range.evaluate(readFocus);
    expect(keyboard.focusVisible).toBe(true);
    expect(keyboard.shadow).toBe("none");
    expect(keyboard.outline).toBe("solid");
  };
  for (const forcedColors of ["none", "active"] as const) {
    await page.emulateMedia({ forcedColors });
    await expectFocusWithoutShadow(seek);
    await expectFocusWithoutShadow(volume);
    await speedButton.click();
    await expect(speed).toBeVisible();
    await expectFocusWithoutShadow(speed);
    await page.keyboard.press("Escape");
    await expect(speed).toBeHidden();
  }
  await page.emulateMedia({ forcedColors: "none" });
  await volume.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  const accent = await volume.evaluate((element) => {
    const style = getComputedStyle(element);
    return { outline: style.outlineColor, accent: style.accentColor };
  });
  expect(accent.outline).toBe(accent.accent);
});

test("Playback speed flyout matches toolbar typography and control sizing", async ({
  page,
  baseURL,
}) => {
  const { player } = await openVideo(page, baseURL);
  const speed = player.getByRole("button", { name: /^Playback speed:/ });
  const stepButtons = player.locator(".prose-video__speed-adjust button");
  const presetButtons = player.locator(".prose-video__speed-presets button");
  await page.addStyleTag({
    content: ".button { background-color: transparent; }",
  });
  for (const theme of ["light", "dark"]) {
    const colors = await setVideoTheme(page, theme);
    await speed.click();
    for (const button of [
      ...(await stepButtons.all()),
      ...(await presetButtons.all()),
    ]) {
      await expect(button).toHaveCSS("background-color", colors.border);
    }
    for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const typography = await player.evaluate((element) => {
        const style = (selector: string) =>
          getComputedStyle(element.querySelector(selector)!);
        return {
          timeFont: style(".prose-video__time").fontFamily,
          presetFont: style(".prose-video__speed-presets button").fontFamily,
          rateFont: style(".prose-video__speed-value").fontFamily,
          titleSize: Number.parseFloat(
            style(".prose-video__menu-title").fontSize,
          ),
          rateSize: Number.parseFloat(
            style(".prose-video__speed-value").fontSize,
          ),
          rootSize: Number.parseFloat(
            getComputedStyle(document.documentElement).fontSize,
          ),
        };
      });
      expect(typography.presetFont).toBe(typography.timeFont);
      expect(typography.rateFont).toBe(typography.timeFont);
      expect(typography.titleSize / typography.rootSize).toBeCloseTo(0.75, 2);
      expect(typography.rateSize / typography.rootSize).toBeCloseTo(0.875, 2);
      for (const button of await presetButtons.all()) {
        const bounds = await button.boundingBox();
        expect(bounds!.width).toBeCloseTo(44, 3);
        expect(bounds!.height).toBeCloseTo(44, 3);
        await expect(button).toHaveCSS("padding", "4px");
        await expect(button).toHaveCSS("background-clip", "content-box");
      }
      for (const stepButton of await stepButtons.all()) {
        const icon = stepButton.locator(".icon");
        const bounds = await icon.boundingBox();
        expect(bounds!.width).toBeCloseTo(20, 3);
        expect(bounds!.height).toBeCloseTo(20, 3);
        await expect(icon).toHaveAttribute("aria-hidden", "true");
        await expect(icon.locator("path")).toHaveCount(1);
        await expect(stepButton).toHaveCSS("padding", "4px");
        await expect(stepButton).toHaveCSS("background-clip", "content-box");
        await stepButton.hover();
        await expect(stepButton).toHaveCSS("background-clip", "content-box");
        await expect(stepButton).toHaveCSS("color", colors.accent);
        await expect(stepButton).toHaveCSS(
          "background-color",
          colors.hoverBackground,
        );
        await stepButton.focus();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Shift+Tab");
        await expect(stepButton).toBeFocused();
        await expect(stepButton).toHaveCSS("outline-offset", "3px");
      }
    }
    await page.keyboard.press("Escape");
  }
  await page.emulateMedia({ forcedColors: "active" });
  await speed.click();
  const increase = player.getByRole("button", {
    name: "Increase playback speed",
    exact: true,
  });
  await increase.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(increase).toBeFocused();
  await expect(increase).toHaveCSS("border-top-style", "solid");
  await expect(increase).toHaveCSS("outline-style", "solid");
});

for (const theme of ["light", "dark"]) {
  test(`Video icon buttons show pressed feedback and outside focus in ${theme}`, async ({
    page,
    baseURL,
  }) => {
    const { player } = await openVideo(page, baseURL);
    const colors = await setVideoTheme(page, theme);
    const mute = player.locator(".prose-video__playback .button--icon").nth(1);
    const initialMuted = await mute.getAttribute("aria-pressed");
    await mute.hover();
    await page.mouse.down();
    await expect(mute).toHaveCSS("background-color", colors.accent);
    await expect(mute).toHaveCSS("color", colors.opaquePanel);
    await expect(mute).toHaveCSS("background-clip", "content-box");
    await expect(mute).toHaveCSS("width", "44px");
    await expect(mute).toHaveCSS("height", "44px");
    await expect(mute).toHaveAttribute("aria-pressed", initialMuted!);
    await page.mouse.up();
    await expect(mute).toHaveAttribute(
      "aria-pressed",
      String(initialMuted !== "true"),
    );
    await expect(mute).toHaveCSS("background-color", colors.hoverBackground);
    await page.mouse.move(0, 0);
    await mute.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(mute).toHaveCSS("outline-style", "solid");
    await expect(mute).toHaveCSS("outline-width", "2px");
    await expect(mute).toHaveCSS("outline-offset", "3px");
    await expect(mute).toHaveCSS("outline-color", colors.accent);
    await page.keyboard.down("Space");
    await expect(mute).toHaveCSS("outline-offset", "3px");
    await page.keyboard.up("Space");
    await expect(mute).toHaveAttribute("aria-pressed", initialMuted!);
    await expect(mute).toHaveCSS("background-color", colors.hoverBackground);
    await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    await expect(mute).toHaveAttribute(
      "aria-pressed",
      String(initialMuted !== "true"),
    );

    const speed = player.getByRole("button", { name: /^Playback speed:/ });
    await speed.hover();
    await page.mouse.down();
    await expect(speed).toHaveCSS("background-color", colors.accent);
    await expect(speed).toHaveCSS("color", colors.opaquePanel);
    await page.mouse.up();
    await expect(player.locator(".prose-video__menu--speed")).toBeVisible();
    await speed.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(speed).toBeFocused();
    await page.keyboard.down("Space");
    await expect(speed).toHaveCSS("background-color", colors.accent);
    await page.keyboard.up("Space");
    await expect(player.locator(".prose-video__menu--speed")).toBeHidden();
    await speed.click();
    const increase = player.getByRole("button", {
      name: "Increase playback speed",
      exact: true,
    });
    await increase.hover();
    await page.mouse.down();
    await expect(increase).toHaveCSS("background-color", colors.accent);
    await expect(increase).toHaveCSS("color", colors.opaquePanel);
    await expect(increase).toHaveCSS("background-clip", "content-box");
    await page.mouse.up();
    await expect(player.locator(".prose-video__speed-value")).toHaveText(
      "1.25×",
    );
    await increase.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(increase).toHaveCSS("outline-offset", "3px");
    const preset = player.getByRole("button", { name: "1.25×", exact: true });
    await preset.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(preset).toHaveCSS("outline-offset", "3px");
    await expect(preset).toHaveAttribute("aria-pressed", "true");
    await preset.hover();
    await page.mouse.down();
    await expect(preset).toHaveCSS("background-color", colors.accent);
    await expect(preset).toHaveCSS("color", colors.opaquePanel);
    await page.mouse.up();
    await speed.click();

    await page.emulateMedia({ forcedColors: "active" });
    await increase.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.down("Space");
    await expect(increase).toHaveCSS("outline-offset", "3px");
    await expect(increase).toHaveCSS("outline-style", "solid");
    await expect(increase).toHaveCSS("width", "44px");
    await expect(increase).toHaveCSS("height", "44px");
    await page.keyboard.up("Space");
    await expect(player.locator(".prose-video__speed-value")).toHaveText(
      "1.50×",
    );
  });
}

test.describe("Server-rendered native fallback", () => {
  test.use({ javaScriptEnabled: false });

  test("Native controls and attribution are available before enhancement", async ({
    page,
    baseURL,
  }) => {
    await page.route(
      (url) => url.origin !== new URL(baseURL!).origin,
      (route) => route.fulfill({ status: 204 }),
    );
    await page.goto("/ai-learnings-from-upgrading-my-blog/");
    await expect(page.getByLabel(videoLabel, { exact: true })).toHaveAttribute(
      "controls",
      "",
    );
    await expect(
      page.locator(".post__content figure figcaption"),
    ).toContainText("ThreeUI demonstration");
    await expect(page.locator(".prose-video__controls")).toHaveCount(0);
  });
});

test("Player mode buttons reflect browser capabilities", async ({
  page,
  baseURL,
}) => {
  const { video, player } = await openVideo(page, baseURL);
  const capabilities = await video.evaluate((element) => ({
    fullscreen: document.fullscreenEnabled,
    pip:
      element instanceof HTMLVideoElement &&
      document.pictureInPictureEnabled &&
      typeof element.requestPictureInPicture === "function" &&
      !element.disablePictureInPicture,
  }));
  const fullscreen = player.getByRole("button", {
    name: "Enter fullscreen",
    exact: true,
  });
  await expect(fullscreen).toHaveCount(capabilities.fullscreen ? 1 : 0);
  const pip = player.getByRole("button", {
    name: "Enter picture-in-picture",
    exact: true,
  });
  await expect(pip).toHaveCount(capabilities.pip ? 1 : 0);
});

test("Fullscreen retains the custom wrapper", async ({ page, baseURL }) => {
  const { player } = await openVideo(page, baseURL);
  await player
    .getByRole("button", { name: "Enter fullscreen", exact: true })
    .click();
  await expect(
    player.getByRole("button", { name: "Exit fullscreen", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        document.fullscreenElement?.classList.contains("prose-video"),
      ),
    )
    .toBe(true);
  const wrapper = page.locator(".prose-video");
  await expect(wrapper).toHaveCSS("margin-inline-start", "0px");
  await expect(wrapper).toHaveCSS("margin-inline-end", "0px");
  await expect
    .poll(() =>
      wrapper.evaluate((element) =>
        Math.abs(element.getBoundingClientRect().width - innerWidth),
      ),
    )
    .toBeLessThan(1);
  await player
    .getByRole("button", { name: "Exit fullscreen", exact: true })
    .click();
  await expect(
    player.getByRole("button", { name: "Enter fullscreen", exact: true }),
  ).toBeVisible();
});

test("Denied PiP requests expose feedback rather than fake success", async ({
  page,
  baseURL,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(document, "pictureInPictureEnabled", {
      value: true,
      configurable: true,
    });
    HTMLVideoElement.prototype.requestPictureInPicture = () =>
      Promise.reject(new DOMException("Denied", "NotAllowedError"));
  });
  const { player } = await openVideo(page, baseURL);
  await player
    .getByRole("button", { name: "Enter picture-in-picture", exact: true })
    .click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Picture-in-picture is unavailable" }),
  ).toBeVisible();
});

test.describe("Playing control visibility", () => {
  test.use({ reducedMotion: "no-preference" });

  test("Mouse movement restores idle fullscreen controls across the window", async ({
    page,
    baseURL,
  }) => {
    const { player } = await openVideo(page, baseURL);
    await expect(
      player.getByRole("button", { name: "Pause video", exact: true }),
    ).toBeAttached();
    await player
      .getByRole("button", { name: "Enter fullscreen", exact: true })
      .click();
    await expect
      .poll(() => page.evaluate(() => document.fullscreenElement !== null))
      .toBe(true);
    await player.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await expect(player).toHaveCSS("opacity", "0");
    await page.evaluate(() => {
      globalThis.dispatchEvent(new MouseEvent("mousemove"));
    });
    await expect(player).toHaveCSS("opacity", "1");
    await expect(player).toHaveCSS("opacity", "0");
    const viewport = page.viewportSize()!;
    await page.mouse.move(viewport.width / 2, 8);
    await expect(player).toHaveCSS("opacity", "1");
    await expect(player).toHaveCSS("opacity", "0");
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    await expect(player).toHaveCSS("opacity", "1");
    await player
      .getByRole("button", { name: "Exit fullscreen", exact: true })
      .click();
    await expect
      .poll(() => page.evaluate(() => document.fullscreenElement === null))
      .toBe(true);
  });

  test("Keyboard focus and open icon menus pin idle controls and dismiss accessibly", async ({
    page,
    baseURL,
  }) => {
    const { player } = await openVideo(page, baseURL);
    const pause = player.getByRole("button", {
      name: "Pause video",
      exact: true,
    });
    await expect(pause).toBeAttached();
    await page.mouse.move(0, 0);
    await expect(player).toHaveCSS("opacity", "0");
    await pause.focus();
    await expect(player).toHaveCSS("opacity", "1");
    const speed = player.getByRole("button", { name: /^Playback speed:/ });
    await speed.focus();
    await page.keyboard.press("Enter");
    const options = player.getByRole("group", {
      name: "Playback speed options",
    });
    await expect(options).toBeVisible();
    await options.getByRole("button", { name: "1.25×", exact: true }).focus();
    await page.mouse.move(0, 0);
    await expect(player).toHaveCSS("opacity", "1");
    await page.keyboard.press("Escape");
    await expect(options).toBeHidden();
    await expect(speed).toBeFocused();
    await speed.click();
    await expect(options).toBeVisible();
    await pause.click();
    await expect(options).toBeHidden();
    await expect(player).toHaveCSS("opacity", "1");
  });
});
