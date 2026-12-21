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
  ["UTextField", "text-field"],
  ["UFieldLabel", "field-label"],
  ["UTextbox", "textbox"],
  ["UFieldError", "field-error"],
  ["UInputField", "input-field"],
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
  "composed fields render associated labels and distinct errors on the server",
  async () => {
    const [field, label, input, error] = compiled.map((item) => item.component);
    const renderField = (id: string) =>
      h(
        field!,
        { id },
        {
          default: ({
            inputId,
            errorId,
          }: {
            inputId: string;
            errorId: string;
          }) => [
            h(label!, { for: inputId }, () => `${id} label`),
            h(input!, {
              id: inputId,
              name: id,
              type: "email",
              required: true,
              "aria-describedby": `hint ${errorId}`,
            }),
            h(error!, { id: errorId }, () => `${id} error`),
          ],
        },
      );
    const html = await renderToString(
      h("form", [renderField("first"), renderField("second")]),
    );

    expect(html).toContain('for="first"');
    expect(html).toContain('name="first"');
    expect(html).toContain('type="email"');
    expect(html).toContain(" required");
    expect(html).toContain('aria-describedby="hint text-field__first-error"');
    expect(html).toContain('id="text-field__first-error"');
    expect(html).toContain('aria-describedby="hint text-field__second-error"');
    expect(html).toContain('id="text-field__second-error"');
  },
);

unitTest(
  "convenience field forwards input attributes and preserves descriptions",
  async () => {
    const app = createSSRApp({
      render: () =>
        h(
          compiled[4]!.component,
          {
            id: "email",
            name: "EMAIL",
            type: "email",
            required: true,
            class: "layout",
            labelClass: "label-layout",
            "aria-describedby": "hint",
          },
          { label: () => "Email", error: () => "Enter an email" },
        ),
    });
    for (const item of compiled) {
      app.component(item.name, item.component);
    }
    const html = await renderToString(app);
    expect(html).toContain('class="text-field layout"');
    expect(html).toContain('class="field-label label-layout"');
    expect(html).toContain('id="email"');
    expect(html).toContain('name="EMAIL"');
    expect(html).toContain('aria-describedby="hint text-field__email-error"');
  },
);

test("composed fields isolate errors and expose native validation results", async ({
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
            <u-text-field id="first" v-slot="{ inputId, errorId, validity }">
              <u-field-label :for="inputId">First email</u-field-label>
              <u-textbox :id="inputId" :aria-describedby="description + ' ' + errorId"
                class="text-field__control" name="FIRST" type="email" required />
              <u-field-error :id="errorId">{{ validity && validity.typeMismatch ? 'Invalid format' : 'Enter an email' }}</u-field-error>
            </u-text-field>
            <u-text-field id="second" v-slot="{ inputId, errorId }">
              <u-field-label :for="inputId">Second email</u-field-label>
              <u-textbox :id="inputId" :aria-describedby="errorId"
                class="text-field__control" name="SECOND" type="email" required />
              <u-field-error :id="errorId">Second error</u-field-error>
            </u-text-field>
            <u-input-field id="third" type="email" required :name="description" :aria-describedby="description">
              <template #label>Third email</template>
              <template #error="{ validity }">{{ validity && validity.typeMismatch ? 'Third format error' : 'Third required' }}</template>
            </u-input-field>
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
  const firstError = page.locator("#text-field__first-error");
  const secondError = page.locator("#text-field__second-error");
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
