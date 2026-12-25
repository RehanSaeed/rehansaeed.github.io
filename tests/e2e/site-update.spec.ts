import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { compileScript, parse } from "vue/compiler-sfc";
import { ref } from "vue";
import { ModuleKind, transpileModule } from "typescript";
import { expect, test } from "@playwright/test";

const { descriptor } = parse(
  readFileSync("app/components/site-update.vue", "utf8"),
);
const source = transpileModule(
  compileScript(descriptor, { id: "site-update-test" }).content,
  { compilerOptions: { module: ModuleKind.CommonJS } },
).outputText;

function mountUpdate(client = true) {
  const errors: unknown[] = [];
  let calls = 0;
  const pwa = {
    updateServiceWorker: () => {
      calls++;
      return Promise.resolve();
    },
  };
  const module = {
    exports: {} as {
      default: {
        setup: (
          props: object,
          context: object,
        ) => {
          update: () => Promise<void>;
          updating: { value: boolean };
          error: { value: string };
        };
      };
    },
  };
  runInNewContext(source, {
    exports: module.exports,
    require: () => ({ defineComponent: (options: unknown) => options }),
    ref,
    window: client ? {} : undefined,
    useNuxtApp: () => ({ $pwa: client ? pwa : undefined }),
    console: {
      error: (...args: unknown[]) => {
        errors.push(args);
      },
    },
  });
  const state = module.exports.default.setup({}, { expose: () => {} });
  return { state, pwa, errors, calls: () => calls };
}

test("Server rendering tolerates a missing PWA injection", async () => {
  const app = mountUpdate(false);
  await app.state.update();
  expect(app.calls()).toBe(0);
  expect(app.errors).toHaveLength(0);
});

test("Update now delegates activation and reload handling to the package", async () => {
  const app = mountUpdate();
  await app.state.update();
  expect(app.calls()).toBe(1);
  expect(app.errors).toHaveLength(0);
  expect(app.state.updating.value).toBe(false);
  expect(app.state.error.value).toBe("");
});

test("Concurrent update clicks invoke the package only once", async () => {
  const app = mountUpdate();
  let complete!: () => void;
  let calls = 0;
  app.pwa.updateServiceWorker = () => {
    calls++;
    return new Promise<void>((resolve) => {
      complete = resolve;
    });
  };
  const update = app.state.update();
  expect(app.state.updating.value).toBe(true);
  await app.state.update();
  expect(calls).toBe(1);
  complete();
  await update;
  expect(app.state.updating.value).toBe(false);
});

test("A package failure is reported and can be retried successfully", async () => {
  const app = mountUpdate();
  app.pwa.updateServiceWorker = () =>
    Promise.reject(new Error("Package update failure"));
  await app.state.update();
  expect(app.errors).toHaveLength(1);
  expect(app.state.error.value).toContain("The update is not ready.");
  expect(app.state.updating.value).toBe(false);
  app.pwa.updateServiceWorker = () => Promise.resolve();
  await app.state.update();
  expect(app.state.error.value).toBe("");
  expect(app.state.updating.value).toBe(false);
});
