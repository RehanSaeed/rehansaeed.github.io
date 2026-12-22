import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { test as unitTest } from "@playwright/test";
import { compileString } from "sass-embedded";
import { ModuleKind, ScriptTarget, transpileModule } from "typescript";
import { createSSRApp, h, type ComponentOptions } from "vue";
import { compileScript, parse } from "vue/compiler-sfc";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "./fixtures";

const loadDependency = createRequire(join(process.cwd(), "package.json"));
const components = [
  ["ULabel", "label"],
  ["UTextbox", "textbox"],
  ["UFieldError", "field-error"],
] as const;
const compiled = components.map(([name, file]) => {
  const { descriptor } = parse(
    readFileSync(`app/components/shared/${file}.vue`, "utf8"),
  );
  const source = transpileModule(
    compileScript(descriptor, { id: `${file}-test`, inlineTemplate: true })
      .content,
    {
      compilerOptions: {
        module: ModuleKind.CommonJS,
        target: ScriptTarget.ESNext,
      },
    },
  ).outputText;
  const componentExports: { default?: ComponentOptions } = {};
  runInNewContext(source, {
    exports: componentExports,
    require: loadDependency,
  });
  if (!componentExports.default) {
    throw new Error(`Missing ${name} component`);
  }
  return {
    name,
    component: componentExports.default,
    source,
    styles: descriptor.styles.map((style) => compileString(style.content).css),
  };
});

unitTest(
  "textboxes render associated labels and distinct errors on the server",
  async () => {
    const renderTextbox = (id: string) =>
      h(
        compiled[1]!.component,
        {
          id,
          name: id,
          type: "email",
          required: true,
          class: "layout",
          labelClass: "label-layout",
          controlClass: "control-layout",
          errorClass: "error-layout",
          "aria-describedby": "hint",
        },
        { label: () => `${id} label`, error: () => `${id} error` },
      );
    const app = createSSRApp({
      render: () =>
        h("form", [renderTextbox("first"), renderTextbox("second")]),
    });
    for (const item of compiled) {
      app.component(item.name, item.component);
    }
    const html = await renderToString(app);
    expect(html).toContain('class="textbox layout"');
    expect(html).toContain('class="label label-layout"');
    expect(html).toContain('class="textbox__control control-layout"');
    expect(html).toContain("error-layout");
    expect(html).toContain('for="first"');
    expect(html).toContain('name="first"');
    expect(html).toContain('type="email"');
    expect(html).toContain(" required");
    expect(html).toContain('aria-describedby="hint textbox__first-error"');
    expect(html).toContain('id="textbox__first-error"');
    expect(html).toContain('aria-describedby="hint textbox__second-error"');
    expect(html).toContain('id="textbox__second-error"');
  },
);

test("textboxes isolate errors and expose native validation results", async ({
  page,
}) => {
  await page.setContent('<div id="app"></div>');
  await page.addStyleTag({
    content: compiled.flatMap((item) => item.styles).join("\n"),
  });
  await page.addScriptTag({
    path: loadDependency.resolve("vue/dist/vue.global.js"),
  });
  await page.addScriptTag({
    content: `{
      const require = (name) => {
        if (name === "vue") return Vue;
        throw new Error("Unexpected field dependency: " + name);
      };
      const components = {};
      ${compiled
        .map(
          (item) => `{
            const exports = {};
            ${item.source}
            components.${item.name} = exports.default;
          }`,
        )
        .join("\n")}
      const app = Vue.createApp({
        data: () => ({ description: "first-hint" }),
        template: \`
          <form>
            <span id="first-hint">First hint</span>
            <span id="second-hint">Second hint</span>
            <u-textbox id="first" name="FIRST" type="email" required :aria-describedby="description">
              <template #label>First email</template>
              <template #error="{ validity }">{{ validity && validity.typeMismatch ? 'Invalid format' : 'Enter an email' }}</template>
            </u-textbox>
            <u-textbox id="second" name="SECOND" type="email" required>
              <template #label>Second email</template>
              <template #error>Second error</template>
            </u-textbox>
            <u-textbox id="third" type="email" required :name="description" :aria-describedby="description">
              <template #label>Third email</template>
              <template #error="{ validity }">{{ validity && validity.typeMismatch ? 'Third format error' : 'Third required' }}</template>
            </u-textbox>
            <button type="button" @click="description = 'second-hint'">Change hint</button>
            <button type="submit">Submit</button>
          </form>\`
      });
      for (const [name, component] of Object.entries(components)) {
        app.component(name, component);
      }
      app.mount("#app");
    }`,
  });

  const first = page.getByRole("textbox", { name: "First email" });
  const second = page.getByRole("textbox", { name: "Second email" });
  const third = page.getByRole("textbox", { name: "Third email" });
  const firstError = page.locator("#textbox__first-error");
  const secondError = page.locator("#textbox__second-error");
  await expect(first).toHaveAttribute("name", "FIRST");
  await expect(first).toHaveAttribute("type", "email");
  await expect(first).toHaveAttribute("required", "");
  await expect(firstError).toBeHidden();
  await expect(secondError).toBeHidden();

  await first.pressSequentially("invalid");
  await second.focus();
  await expect(firstError).toBeVisible();
  await expect(firstError).toHaveText("Invalid format");
  await expect(secondError).toBeHidden();
  await expect(first).toHaveAccessibleDescription("First hint Invalid format");
  await page.getByRole("button", { name: "Change hint" }).click();
  await expect(first).toHaveAccessibleDescription("Second hint Invalid format");
  await expect(third).toHaveAttribute("name", "second-hint");

  await first.fill("reader@example.com");
  await second.focus();
  await expect(firstError).toBeHidden();
  await expect(secondError).toBeHidden();

  await first.fill("");
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(firstError).toBeVisible();
  await expect(firstError).toHaveText("Enter an email");
  await expect(first).toBeFocused();

  await third.pressSequentially("invalid");
  await first.focus();
  await expect(third).toHaveAccessibleDescription(
    "Second hint Third format error",
  );
});

test("textboxes refresh validity after reactive changes and form reset", async ({
  page,
}) => {
  await page.setContent('<div id="app"></div>');
  await page.addStyleTag({
    content: compiled.flatMap((item) => item.styles).join("\n"),
  });
  await page.addScriptTag({
    path: loadDependency.resolve("vue/dist/vue.global.js"),
  });
  await page.addScriptTag({
    content: `{
      const require = (name) => {
        if (name === "vue") return Vue;
        throw new Error("Unexpected field dependency: " + name);
      };
      const components = {};
      ${compiled
        .map(
          (item) => `{
            const exports = {};
            ${item.source}
            components.${item.name} = exports.default;
          }`,
        )
        .join("\n")}
      const app = Vue.createApp({
        data: () => ({
          inputType: "email",
          inputPattern: null,
          controlledValue: "not-an-email",
        }),
        template: \`
          <form>
            <u-textbox id="dynamic" :type="inputType" :pattern="inputPattern">
              <template #label>Dynamic email</template>
              <template #error="{ validity }">{{ validity && validity.patternMismatch ? 'Pattern mismatch' : validity && validity.typeMismatch ? 'Email mismatch' : 'Valid' }}</template>
            </u-textbox>
            <label for="input-type">Input type</label>
            <select id="input-type" v-model="inputType">
              <option value="email">Email</option>
              <option value="text">Text</option>
            </select>
            <label for="input-pattern">Input pattern</label>
            <select id="input-pattern" v-model="inputPattern">
              <option :value="null">No pattern</option>
              <option value="[0-9]+">Digits only</option>
            </select>
            <u-textbox id="controlled" type="email" :value="controlledValue">
              <template #label>Controlled email</template>
              <template #error="{ validity }">{{ validity && validity.typeMismatch ? 'Email mismatch' : 'Valid' }}</template>
            </u-textbox>
            <label for="controlled-value">Controlled email value</label>
            <select id="controlled-value" v-model="controlledValue">
              <option value="not-an-email">Invalid</option>
              <option value="reader@example.com">Valid</option>
            </select>
            <u-textbox id="reset" type="email" required>
              <template #label>Reset email</template>
              <template #error="{ validity }">{{ validity && validity.valueMissing ? 'Required' : validity && validity.typeMismatch ? 'Email mismatch' : 'Valid' }}</template>
            </u-textbox>
            <button type="reset">Reset form</button>
            <u-textbox id="custom" ref="custom">
              <template #label>Custom validation</template>
              <template #error="{ validity }">{{ validity && validity.customError ? 'Custom validation error' : 'No custom validation error' }}</template>
            </u-textbox>
            <button type="button" @click="$refs.custom.setCustomValidity('Custom validation failed')">Set custom validity</button>
            <button type="button" @click="$refs.custom.setCustomValidity('')">Clear custom validity</button>
            <u-textbox id="search" aria-label="Search" />
          </form>\`
      });
      for (const [name, component] of Object.entries(components)) {
        app.component(name, component);
      }
      app.mount("#app");
    }`,
  });

  const dynamic = page.getByRole("textbox", { name: "Dynamic email" });
  const dynamicError = page.locator("#textbox__dynamic-error");
  await dynamic.fill("not-an-email");
  await expect(dynamicError).toHaveText("Email mismatch");
  await page.getByLabel("Input type").selectOption("text");
  await expect(dynamic).toHaveAttribute("type", "text");
  await expect(dynamicError).toHaveText("Valid");
  await page.getByLabel("Input pattern").selectOption("[0-9]+");
  await expect(dynamic).toHaveAttribute("pattern", "[0-9]+");
  await expect(dynamicError).toHaveText("Pattern mismatch");

  const controlled = page.getByRole("textbox", { name: "Controlled email" });
  const controlledError = page.locator("#textbox__controlled-error");
  await controlled.fill("not-an-email");
  await expect(controlledError).toHaveText("Email mismatch");
  await page
    .getByLabel("Controlled email value")
    .selectOption("reader@example.com");
  await expect(controlledError).toHaveText("Valid");
  await expect(controlled).toHaveValue("reader@example.com");

  const reset = page.getByRole("textbox", { name: "Reset email" });
  const resetError = page.locator("#textbox__reset-error");
  await reset.fill("not-an-email");
  await expect(resetError).toHaveText("Email mismatch");
  const resetButton = page.getByRole("button", { name: "Reset form" });
  await resetButton.press("Enter");
  await expect(reset).toHaveValue("");
  await expect(resetError).toHaveText("Required");

  const customError = page.locator("#textbox__custom-error");
  await expect(customError).toHaveText("No custom validation error");
  await page.getByRole("button", { name: "Set custom validity" }).click();
  await expect(customError).toHaveText("Custom validation error");
  await page.getByRole("button", { name: "Clear custom validity" }).click();
  await expect(customError).toHaveText("No custom validation error");

  const search = page.getByRole("textbox", { name: "Search" });
  await expect(search).not.toHaveAttribute("aria-describedby");
  await expect(page.locator("#textbox__search-error")).toHaveCount(0);
});
