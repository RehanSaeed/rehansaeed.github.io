import type { E2EFixtures } from "./fixtures";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

test.use({ trace: "retain-on-failure" });

const dialogs = [
  {
    title: "Search",
    trigger: "Open search",
    activate: (opener: Locator) => opener.click(),
  },
  {
    title: "Share",
    trigger: "Share",
    activate: (opener: Locator) => opener.press("Enter"),
  },
  {
    title: "Buy me a Coffee",
    trigger: "Buy me a Coffee",
    activate: (opener: Locator) => opener.press("Enter"),
  },
];

const pauseDialogExit = () => {
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const getAnimations = Element.prototype.getAnimations;
  Element.prototype.getAnimations = function (options) {
    const animations: Animation[] = Reflect.apply(getAnimations, this, [
      options,
    ]);
    if (
      this instanceof HTMLDialogElement &&
      this.classList.contains("dialog--exiting")
    ) {
      for (const animation of animations) {
        if (
          animation instanceof CSSTransition &&
          ["transform", "clip-path"].includes(animation.transitionProperty)
        ) {
          animation.pause();
        }
      }
    }
    return animations;
  };
};

interface IBox {
  /** Distance from the viewport's left edge, in CSS pixels. */
  x: number;
  /** Distance from the viewport's top edge, in CSS pixels. */
  y: number;
  /** Width in CSS pixels. */
  width: number;
  /** Height in CSS pixels. */
  height: number;
}

interface IOpenerMorph {
  /** Whether the dialog was open when the morph started. */
  open: boolean;
  /** Properties transitioned by the morph. */
  properties: string[];
  /** The dialog's visible box at the start of the morph. */
  start: IBox;
  /** The dialog's visible box at the end of the morph. */
  end: IBox;
}

// Records each dialog morph as it starts, so a slow machine cannot finish it
// before it is measured. The visible box is the dialog's transformed bounds
// less any clip-path inset, at both ends of the transition.
const recordOpenerMorphs = () => {
  const morphs: IOpenerMorph[] = [];
  Reflect.set(globalThis, "openerMorphs", morphs);
  document.addEventListener(
    "transitionrun",
    (event) => {
      const dialog = event.target;
      if (
        !(dialog instanceof HTMLDialogElement) ||
        event.propertyName !== "transform"
      ) {
        return;
      }
      const transitions = dialog
        .getAnimations()
        .filter(
          (animation): animation is CSSTransition =>
            animation instanceof CSSTransition &&
            ["transform", "clip-path"].includes(animation.transitionProperty),
        );
      const times = transitions.map((transition) => transition.currentTime);
      const measure = (progress: "start" | "end"): IBox => {
        for (const transition of transitions) {
          const duration = Number(
            transition.effect?.getComputedTiming().duration,
          );
          transition.currentTime = progress === "start" ? 0 : duration - 0.01;
        }
        const rect = dialog.getBoundingClientRect();
        const insets =
          /^inset\(([^)]*?)(?: round .*)?\)$/.exec(
            getComputedStyle(dialog).clipPath,
          )?.[1] ?? "0";
        const [top = 0, right = top, bottom = top, left = right] = insets
          .split(" ")
          .map((value) => Number.parseFloat(value));
        return {
          x: rect.left + left,
          y: rect.top + top,
          width: rect.width - left - right,
          height: rect.height - top - bottom,
        };
      };
      morphs.push({
        open: dialog.open,
        properties: transitions.map(
          (transition) => transition.transitionProperty,
        ),
        start: measure("start"),
        end: measure("end"),
      });
      for (const [index, transition] of transitions.entries()) {
        transition.currentTime = times[index] ?? 0;
      }
    },
    { capture: true },
  );
};

const getOpenerMorphs = (page: Page) =>
  page.evaluate(
    () => Reflect.get(globalThis, "openerMorphs") as IOpenerMorph[],
  );

// Records the opener's box on every click, when the app measures it: Playwright
// may scroll while clicking, and hover or focus can scale the button.
const recordActivationBox = (opener: Locator) =>
  opener.evaluate((element) => {
    document.addEventListener(
      "click",
      () => {
        const { x, y, width, height } = element.getBoundingClientRect();
        Reflect.set(element, "activationBox", { x, y, width, height });
      },
      { capture: true },
    );
  });

const getActivationBox = (opener: Locator) =>
  opener.evaluate(
    (element) => Reflect.get(element, "activationBox") as IBox | undefined,
  );

const expectMorphAtButton = (
  morph: IOpenerMorph | undefined,
  progress: "start" | "end",
  button: IBox | undefined,
) => {
  expect(morph?.properties).toEqual(
    expect.arrayContaining(["transform", "clip-path"]),
  );
  expect(button).toBeDefined();
  for (const key of ["x", "y", "width", "height"] as const) {
    expect(Math.abs(morph![progress][key] - button![key])).toBeLessThan(2);
  }
};

const waitForDialogToSettle = async (dialog: Locator) => {
  await expect(dialog).toBeVisible();
  await expect
    .poll(() => dialog.evaluate((element) => element.getAnimations().length))
    .toBe(0);
};

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test.describe(`Dialogs with ${reducedMotion} motion`, () => {
    test.use({ reducedMotion });

    for (const { title, trigger } of dialogs) {
      async function verifyDialogFocusRestoration({
        page,
      }: Pick<E2EFixtures, "page">) {
        await page.clock.install();
        // Exercise the share dialog rather than the platform's native share UI.
        await page.addInitScript(() => {
          Object.defineProperty(navigator, "share", { value: undefined });
        });
        // Keep dialog coverage independent of the newest post and page transitions.
        await page.goto(
          title === "Search"
            ? "/"
            : "/on-the-etiquette-of-pull-request-comments/",
        );
        const opener = page
          .getByRole("button", { name: trigger, exact: true })
          .first();
        const dialog = page.getByRole("dialog", { name: title, exact: true });
        const closedDialog = page.getByRole("dialog", {
          name: title,
          exact: true,
          includeHidden: true,
        });

        await opener.click();
        await expect(dialog).toBeVisible();
        await page
          .getByRole("button", { name: `Close ${title}`, exact: true })
          .click();
        await expect(closedDialog).toBeHidden();
        await expect(opener).toBeFocused();

        await opener.click();
        await expect(dialog).toBeVisible();
        // Check absence after the tooltip's opening delay, not just immediately.
        await page.clock.fastForward(1000);
        await expect(page.getByRole("tooltip")).toHaveCount(0);
        await page.keyboard.press("Escape");
        await expect(closedDialog).toBeHidden();
        await expect(opener).toBeFocused();

        await opener.press("Enter");
        await expect(dialog).toBeVisible();
        // Keyboard reopening must not schedule a delayed tooltip either.
        await page.clock.fastForward(1000);
        await expect(page.getByRole("tooltip")).toHaveCount(0);
        const close = dialog.getByRole("button", {
          name: `Close ${title}`,
          exact: true,
        });
        await close.focus();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Shift+Tab");
        await expect(close).toBeFocused();
        const tooltip = page.getByRole("tooltip", {
          name: `Close ${title}`,
          exact: true,
        });
        await expect(tooltip).toBeVisible();
        await expect(close).toHaveAccessibleDescription(`Close ${title}`);
        await page.keyboard.press("Escape");
        await expect(tooltip).toBeHidden();
        await expect(dialog).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(closedDialog).toBeHidden();
        await expect(opener).toBeFocused();
      }

      test(`${title} closes and reopens with keyboard focus restored`, async ({
        page,
      }) => {
        await expect(
          verifyDialogFocusRestoration({
            page,
          }),
        ).resolves.toBeUndefined();
      });
    }
  });
}

test.describe("Dialog transitions", () => {
  test.use({ reducedMotion: "no-preference" });

  test.afterEach(async ({ page }, testInfo) => {
    if (
      testInfo.title.includes("remains interactive after client navigation") &&
      !page.isClosed()
    ) {
      await testInfo.attach("dialog-navigation-lifecycle", {
        body: JSON.stringify(
          await page.evaluate(() => {
            const events: unknown = Reflect.get(
              window,
              "dialogNavigationEvents",
            );
            const pointerEvents: unknown = Reflect.get(
              window,
              "dialogNavigationPointerEvents",
            );
            const pointerEventCounts: unknown = Reflect.get(
              window,
              "dialogNavigationPointerEventCounts",
            );
            const openerEvents: unknown = Reflect.get(
              window,
              "dialogNavigationOpenerEvents",
            );
            const close = document.querySelector(
              ".dialog[open] .dialog__close",
            );
            const box = close?.getBoundingClientRect();
            const hit = box
              ? document.elementFromPoint(
                  box.x + box.width / 2,
                  box.y + box.height / 2,
                )
              : null;
            return {
              events,
              pointerEvents,
              pointerEventCounts,
              openerEvents,
              root: document.documentElement.className,
              hit: hit?.tagName,
              hitClass: hit?.getAttribute("class"),
              tooltip: !!document.querySelector('[role="tooltip"]'),
            };
          }),
          null,
          2,
        ),
        contentType: "application/json",
      });
    }
  });

  for (const { title, trigger } of dialogs.slice(1)) {
    test(`${title} remains interactive after client navigation`, async ({
      page,
    }) => {
      // Keep native navigation and animation clocks real in this regression.
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "share", { value: undefined });
        const events: Array<Record<string, unknown>> = [];
        Reflect.set(window, "dialogNavigationEvents", events);
        const pointerEvents: Array<Record<string, unknown>> = [];
        const pointerEventCounts: Record<string, number> = {};
        const openerEvents: Array<Record<string, unknown>> = [];
        Reflect.set(window, "dialogNavigationOpenerEvents", openerEvents);
        Reflect.set(window, "dialogNavigationPointerEvents", pointerEvents);
        Reflect.set(
          window,
          "dialogNavigationPointerEventCounts",
          pointerEventCounts,
        );
        const identities = new WeakMap<Element, number>();
        let nextIdentity = 0;
        const describeElement = (element: Element | null) => {
          if (!element) {
            return null;
          }
          if (!identities.has(element)) {
            identities.set(element, ++nextIdentity);
          }
          return {
            identity: identities.get(element),
            connected: element.isConnected,
            tag: element.tagName,
            id: element.id,
            class: element.getAttribute("class"),
          };
        };
        const openerSelector = ".post__share > button, .post__support > button";
        const controlState = () =>
          [...document.querySelectorAll<HTMLButtonElement>(openerSelector)].map(
            (button) => {
              const dialog = button.parentElement?.querySelector("dialog");
              return {
                button: describeElement(button),
                disabled: button.disabled,
                hydrating: button.classList.contains("button--hydrating"),
                dialog: describeElement(dialog ?? null),
                open: dialog?.open,
                display: dialog ? getComputedStyle(dialog).display : undefined,
              };
            },
          );
        const recordOpener = (phase: string, event: MouseEvent) => {
          if (openerEvents.length === 32) {
            openerEvents.splice(8, 1);
          }
          openerEvents.push({
            phase,
            at: performance.now(),
            eventTime: event.timeStamp,
            target: describeElement(
              event.target instanceof Element ? event.target : null,
            ),
            defaultPrevented: event.defaultPrevented,
            controls: controlState(),
            nativeShare: typeof navigator.share,
          });
        };
        for (const type of [
          "pointermove",
          "pointerdown",
          "mousedown",
          "mouseup",
          "click",
        ] as const) {
          window.addEventListener(
            type,
            (event) => {
              const close = document.querySelector(
                ".dialog[open] .dialog__close",
              );
              const opener =
                (event.target instanceof Element
                  ? event.target.closest<HTMLButtonElement>(openerSelector)
                  : null) ??
                document.querySelector<HTMLButtonElement>(openerSelector);
              const control = close ?? opener;
              if (!control) {
                return;
              }
              pointerEventCounts[type] = (pointerEventCounts[type] ?? 0) + 1;
              // Preserve the first eight samples and the latest 24 retries.
              if (pointerEvents.length === 32) {
                pointerEvents.splice(8, 1);
              }
              const box = control.getBoundingClientRect();
              const viewport = window.visualViewport;
              pointerEvents.push({
                type,
                at: performance.now(),
                eventTime: event.timeStamp,
                trusted: event.isTrusted,
                phase: close ? "modal-open" : "opener",
                controls: close ? undefined : controlState(),
                target: describeElement(
                  event.target instanceof Element ? event.target : null,
                ),
                hit: describeElement(
                  document.elementFromPoint(event.clientX, event.clientY),
                ),
                centerHit: describeElement(
                  document.elementFromPoint(
                    box.x + box.width / 2,
                    box.y + box.height / 2,
                  ),
                ),
                control: {
                  x: box.x,
                  y: box.y,
                  width: box.width,
                  height: box.height,
                },
                client: { x: event.clientX, y: event.clientY },
                page: { x: event.pageX, y: event.pageY },
                screen: { x: event.screenX, y: event.screenY },
                scroll: { x: window.scrollX, y: window.scrollY },
                viewport: {
                  width: window.innerWidth,
                  height: window.innerHeight,
                  offsetLeft: viewport?.offsetLeft,
                  offsetTop: viewport?.offsetTop,
                  scale: viewport?.scale,
                },
              });
            },
            { capture: true, passive: true },
          );
        }
        window.addEventListener(
          "click",
          (event) => {
            if (!document.querySelector(openerSelector)) {
              return;
            }
            recordOpener("capture", event);
            // Observe after dispatch and Vue's queued update without delaying input.
            requestAnimationFrame(() => {
              recordOpener("next-frame", event);
            });
          },
          { capture: true, passive: true },
        );
        window.addEventListener(
          "click",
          (event) => {
            if (document.querySelector(openerSelector)) {
              recordOpener("bubble", event);
            }
          },
          { passive: true },
        );
        const record = (kind: string, id?: number, details?: unknown) => {
          events.push({
            kind,
            at: performance.now(),
            root: document.documentElement.className,
            id,
            details,
            controls: controlState(),
          });
        };
        if (typeof document.startViewTransition === "function") {
          let sequence = 0;
          const start = document.startViewTransition.bind(document);
          document.startViewTransition = (update) => {
            const id = ++sequence;
            const transition = start(update);
            Reflect.set(
              window,
              "dialogNavigationFinished",
              transition.finished,
            );
            record("transition-start", id);
            const skip = transition.skipTransition.bind(transition);
            transition.skipTransition = () => {
              record("transition-skip", id);
              skip();
            };
            void transition.ready.then(
              () => {
                record("transition-ready", id);
              },
              (error: unknown) => {
                record("transition-ready-rejected", id, String(error));
              },
            );
            void transition.finished.then(
              () => {
                record("transition-finished", id);
              },
              (error: unknown) => {
                record("transition-finished-rejected", id, String(error));
              },
            );
            return transition;
          };
        }
        document.addEventListener(
          "beforetoggle",
          (event) => {
            if (event.target instanceof HTMLDialogElement) {
              record("dialog-beforetoggle", undefined, {
                newState:
                  event instanceof ToggleEvent ? event.newState : undefined,
              });
            }
          },
          true,
        );
      });
      await page.goto("/");
      await expect(
        page.getByRole("button", { name: "Open search", exact: true }),
      ).toBeEnabled();
      await page.locator(".post-card__title").first().click();
      // Protocol auto-scroll during a snapshot can desynchronise Firefox's visual viewport.
      // Finish navigation before scrolling to the offscreen Share/Coffee controls.
      await expect
        .poll(() =>
          page.evaluate(() => Reflect.has(window, "dialogNavigationFinished")),
        )
        .toBe(true);
      await page.evaluate(async () => {
        const finished: unknown = Reflect.get(
          window,
          "dialogNavigationFinished",
        );
        await Promise.resolve(finished);
      });

      const opener = page
        .getByRole("button", { name: trigger, exact: true })
        .first();
      const dialog = page.getByRole("dialog", { name: title, exact: true });
      await opener.click();
      await expect(dialog).toBeVisible();
      await dialog
        .getByRole("button", { name: `Close ${title}`, exact: true })
        .click();
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
    });
  }

  test("a queued close event does not close a reopened dialog", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page
      .getByRole("button", { name: "Open search", exact: true })
      .click();
    const dialog = page.locator(".search-dialogue");
    await expect(dialog).toBeVisible();
    await dialog.evaluate(async (element: HTMLDialogElement) => {
      const closed = new Promise<void>((resolve) => {
        element.addEventListener(
          "close",
          () => {
            resolve();
          },
          { once: true },
        );
      });
      element.close();
      element.showModal();
      await closed;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    });
    await expect(dialog).toHaveJSProperty("open", true);
    await expect(dialog).toBeVisible();

    await dialog.evaluate((element: HTMLDialogElement) => {
      element.close();
    });
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Open search", exact: true }),
    ).toBeFocused();
  });

  test("animates the dialog and backdrop on entrance and exit", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "Open search", exact: true }),
    ).toBeEnabled();
    const dialog = page.locator(".search-dialogue");
    const sample = (phase: "enter" | "leave") =>
      dialog.evaluate(async (element: HTMLDialogElement, phase) => {
        // Capture transitions when their target class changes, before another paint.
        await new Promise<void>((resolve) => {
          const native =
            CSS.supports("transition-behavior", "allow-discrete") &&
            CSS.supports("overlay", "auto");
          const observer = new MutationObserver(() => {
            const ready =
              native && phase === "enter"
                ? element.open &&
                  element.classList.contains("dialog--from-opener") &&
                  !element.classList.contains("dialog--preparing")
                : native
                  ? element.classList.contains("dialog--exiting")
                  : element.classList.contains(`dialog-${phase}-active`) &&
                    element.classList.contains(`dialog-${phase}-to`);
            if (!ready) {
              return;
            }
            observer.disconnect();
            resolve();
          });
          observer.observe(element, {
            attributes: true,
            attributeFilter: ["class"],
          });
          if (phase === "enter") {
            document
              .querySelector<HTMLButtonElement>(".search-button")!
              .click();
          } else {
            element.querySelector<HTMLButtonElement>(".dialog__close")!.click();
          }
        });
        const animations = element
          .getAnimations({ subtree: true })
          .filter((animation) => animation instanceof CSSTransition)
          .filter(
            (animation) =>
              animation.effect instanceof KeyframeEffect &&
              animation.effect.target === element,
          );
        for (const animation of animations) {
          const { activeDuration, delay } =
            animation.effect!.getComputedTiming();
          animation.pause();
          animation.currentTime = (delay ?? 0) + activeDuration / 2;
        }
        const frame = {
          opacity: Number(getComputedStyle(element).opacity),
          backdropOpacity: Number(
            getComputedStyle(element, "::backdrop").opacity,
          ),
          display: getComputedStyle(element).display,
          translateY: Number.parseFloat(
            getComputedStyle(element).translate.split(" ")[1] ?? "0",
          ),
          scale: getComputedStyle(element).scale,
          transform: getComputedStyle(element).transform,
          easing: animations
            .filter((animation) => animation.transitionProperty === "transform")
            .map((animation) => animation.effect!.getTiming().easing),
          open: element.open,
        };
        for (const animation of animations) {
          animation.finish();
        }
        return frame;
      }, phase);

    const entrance = await sample("enter");
    const exit = await sample("leave");

    for (const frame of [entrance, exit]) {
      expect(frame.opacity).toBeGreaterThan(0);
      expect(frame.opacity).toBeLessThan(1);
      expect(frame.backdropOpacity).toBeGreaterThan(0);
      expect(frame.backdropOpacity).toBeLessThan(1);
      expect(frame.display).not.toBe("none");
      expect(frame.scale).toBe("none");
    }
    expect(entrance.translateY).toBe(0);
    expect(entrance.transform).not.toBe("none");
    expect(exit.transform).not.toBe("none");
    expect(entrance.open).toBe(true);
    expect(exit.open).toBe(true);
    expect(entrance.easing).toEqual(["cubic-bezier(0.165, 0.84, 0.44, 1)"]);
    expect(exit.easing).toEqual(["cubic-bezier(0.895, 0.03, 0.685, 0.22)"]);
    await expect(dialog).toHaveCSS("display", "none");
    await expect(dialog).toHaveJSProperty("open", false);
  });

  test.describe("Dialog opener animation", () => {
    test.use({ reducedMotion: "no-preference" });

    for (const viewport of [
      { width: 1280, height: 900 },
      { width: 390, height: 844 },
    ]) {
      for (const { title, trigger, activate } of dialogs) {
        test(`${title} opens from its button at ${viewport.width}px`, async ({
          page,
        }) => {
          await page.setViewportSize(viewport);
          await page.addInitScript(recordOpenerMorphs);
          await page.addInitScript(() => {
            Object.defineProperty(navigator, "share", { value: undefined });
          });
          await page.goto(
            title === "Search"
              ? "/"
              : "/on-the-etiquette-of-pull-request-comments/",
          );
          const opener = page.getByRole("button", {
            name: trigger,
            exact: true,
          });
          await expect(opener).toBeEnabled();
          await opener.scrollIntoViewIfNeeded();
          await opener.focus();
          await recordActivationBox(opener);
          await activate(opener);

          const dialog = page.getByRole("dialog", { name: title, exact: true });
          await expect.poll(() => getOpenerMorphs(page)).toHaveLength(1);
          const [entry] = await getOpenerMorphs(page);
          expectMorphAtButton(entry, "start", await getActivationBox(opener));

          await waitForDialogToSettle(dialog);
          await dialog
            .getByRole("button", { name: `Close ${title}`, exact: true })
            .click();
          await expect(dialog).toBeHidden();
          await expect(opener).toBeFocused();
        });
      }
    }

    test("closes into its button, then restores focus", async ({ page }) => {
      await page.addInitScript(recordOpenerMorphs);
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "share", { value: undefined });
      });
      await page.goto("/on-the-etiquette-of-pull-request-comments/");
      const opener = page.getByRole("button", { name: "Share", exact: true });
      await recordActivationBox(opener);
      await opener.click();
      const dialog = page.getByRole("dialog", { name: "Share", exact: true });
      await waitForDialogToSettle(dialog);
      await dialog.getByRole("button", { name: "Close Share" }).click();
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();

      const [, exit] = await getOpenerMorphs(page);
      expect(exit?.open).toBe(true);
      expectMorphAtButton(exit, "end", await getActivationBox(opener));
    });

    test.describe("interrupted exit", () => {
      test.beforeEach(async ({ page }) => {
        await page.clock.install();
        await page.addInitScript(pauseDialogExit);
        await page.goto("/");
        await page.getByRole("button", { name: "Open search" }).click();
        const dialog = page.getByRole("dialog", { name: "Search" });
        await expect(dialog).toBeVisible();
        await page.clock.pauseAt(Date.now() + 1000);
        await dialog
          .getByRole("button", { name: "Close Search" })
          .evaluate((button: HTMLElement) => {
            button.click();
          });
        await page.clock.runFor(64);
        await expect(dialog).toHaveClass(/dialog--exiting|dialog-leave-active/);
        await expect(dialog).toHaveJSProperty("open", true);
      });

      test("finishes closing when reduced motion is enabled", async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await expect(page.locator(".search-dialogue")).toBeHidden();
        await expect(
          page.getByRole("button", { name: "Open search" }),
        ).toBeFocused();
      });

      test("cancels the exit if reopened", async ({ page }) => {
        await page.locator(".search-button").evaluate((button: HTMLElement) => {
          button.click();
        });
        await page.clock.runFor(64);
        const dialog = page.getByRole("dialog", { name: "Search" });
        await expect(dialog).toBeVisible();
        await expect(dialog).not.toHaveClass(/dialog--exiting/);
        await expect(
          dialog.getByRole("searchbox", { name: "Search" }),
        ).toBeFocused();
      });
    });

    test.describe("forced colors", () => {
      test.use({ forcedColors: "active" });

      test("outlines the dialog", async ({ page }) => {
        await page.goto("/");
        await page
          .getByRole("button", { name: "Open search", exact: true })
          .click();
        const dialog = page.getByRole("dialog", {
          name: "Search",
          exact: true,
        });
        await expect(dialog).toBeVisible();
        await expect(dialog).not.toHaveCSS("border-top-width", "0px");
      });
    });

    test("keeps the dialog within a 200% zoom viewport", async ({ page }) => {
      await page.setViewportSize({ width: 640, height: 450 });
      await page.goto("/");
      await page
        .getByRole("button", { name: "Open search", exact: true })
        .click();
      const dialog = page.getByRole("dialog", { name: "Search", exact: true });
      // Measure the settled layout, not the box while it grows from the button.
      await waitForDialogToSettle(dialog);
      const close = dialog.getByRole("button", {
        name: "Close Search",
        exact: true,
      });
      for (const box of [
        await dialog.boundingBox(),
        await close.boundingBox(),
      ]) {
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.y).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(640);
        expect(box!.y + box!.height).toBeLessThanOrEqual(450);
      }
    });

    test("opens a search deep link without an opener animation", async ({
      page,
    }) => {
      await page.goto("/?search=Schema.NET");
      const dialog = page.getByRole("dialog", { name: "Search", exact: true });
      await expect(dialog).toBeVisible();
      expect(
        await dialog.evaluate((element) =>
          element
            .getAnimations()
            .some(
              (animation) =>
                animation instanceof CSSTransition &&
                animation.transitionProperty === "transform",
            ),
        ),
      ).toBe(false);
      await expect(
        dialog.getByRole("searchbox", { name: "Search", exact: true }),
      ).toBeFocused();
    });
  });

  test("falls back to Vue transitions without discrete-transition support", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const supports = CSS.supports.bind(CSS);
      Object.defineProperty(CSS, "supports", {
        value: (property: string, value?: string) =>
          property === "transition-behavior"
            ? false
            : value === undefined
              ? supports(property)
              : supports(property, value),
      });
    });
    await page.goto("/");
    const opener = page.getByRole("button", {
      name: "Open search",
      exact: true,
    });
    const dialog = page.locator(".search-dialogue");

    await opener.click();
    await expect(dialog).toHaveClass(/dialog-enter-active/);
    await expect(dialog).toBeVisible();
    await page.getByRole("button", { name: "Close Search" }).click();
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("opens and closes without constructable stylesheets", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(CSSStyleSheet.prototype, "replaceSync");
    });
    await page.goto("/");
    const opener = page.getByRole("button", { name: "Open search" });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: "Search" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Close Search" }).click();
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("skips transitions when reduced motion is requested", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page
      .getByRole("button", { name: "Open search", exact: true })
      .click();
    const dialog = page.locator(".search-dialogue");
    const open = await dialog.evaluate((element) => ({
      opacity: getComputedStyle(element).opacity,
      translate: getComputedStyle(element).translate,
      scale: getComputedStyle(element).scale,
      animations: element.getAnimations().length,
    }));

    expect(open).toEqual({
      opacity: "1",
      translate: "none",
      scale: "none",
      animations: 0,
    });
    await page
      .getByRole("button", { name: "Close Search", exact: true })
      .click();
    await expect(dialog).toBeHidden();
    expect(
      await dialog.evaluate((element: HTMLDialogElement) => ({
        open: element.open,
        display: getComputedStyle(element).display,
        animations: element.getAnimations().length,
      })),
    ).toEqual({ open: false, display: "none", animations: 0 });
  });
});
