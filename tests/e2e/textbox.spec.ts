import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { test as unitTest } from "@playwright/test";
import { compileString } from "sass-embedded";
import { ModuleKind, ScriptTarget, transpileModule } from "typescript";
import { h, type ComponentOptions } from "vue";
import { compileScript, parse } from "vue/compiler-sfc";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "./fixtures";

const loadDependency = createRequire(join(process.cwd(), "package.json"));
const { descriptor } = parse(
  readFileSync("app/components/shared/textbox.vue", "utf8"),
);
const source = transpileModule(
  compileScript(descriptor, { id: "textbox-test", inlineTemplate: true })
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
  throw new Error("Missing textbox component");
}
const textbox = componentExports.default;
const styles = compileString(descriptor.styles[0]!.content).css;

unitTest(
  "textbox renders native attributes and distinct error references on the server",
  async () => {
    const html = await renderToString(
      h("form", [
        h(textbox, {
          id: "first",
          error: "First error",
          name: "FIRST",
          type: "email",
          required: true,
          "aria-describedby": "hint",
        }),
        h(textbox, { id: "second", error: "Second error" }),
      ]),
    );
    expect(html).toContain('name="FIRST"');
    expect(html).toContain('type="email"');
    expect(html).toContain(" required");
    expect(html).toContain('aria-describedby="hint textbox__first-error"');
    expect(html).toContain('id="textbox__first-error"');
    expect(html).toContain('aria-describedby="textbox__second-error"');
    expect(html).toContain('id="textbox__second-error"');
  },
);

test("textbox instances forward attributes and show only their own errors", async ({
  page,
}) => {
  await page.setContent('<div id="app"></div>');
  await page.addStyleTag({ content: styles });
  await page.addScriptTag({
    path: loadDependency.resolve("vue/dist/vue.global.js"),
  });
  await page.addScriptTag({
    content: `{
      const exports = {};
      const require = (name) => {
        if (name === "vue") return Vue;
        throw new Error("Unexpected textbox dependency: " + name);
      };
      ${source}
      Vue.createApp({
        components: { UTextbox: exports.default },
        data: () => ({ description: "first-hint" }),
        template: \`
          <form>
            <label for="first">First email</label>
            <span id="first-hint">First hint</span>
            <span id="second-hint">Second hint</span>
            <u-textbox id="first" name="FIRST" type="email" required
              placeholder="First placeholder" error="First error"
              :aria-describedby="description" />
            <label for="second">Second email</label>
            <u-textbox id="second" name="SECOND" type="email" required
              error="Second error" />
            <button type="button" @click="description = 'second-hint'">Change hint</button>
          </form>\`
      }).mount("#app");
    }`,
  });

  const first = page.getByRole("textbox", { name: "First email" });
  const second = page.getByRole("textbox", { name: "Second email" });
  const firstError = page.getByText("First error", { exact: true });
  const secondError = page.getByText("Second error", { exact: true });
  await expect(first).toHaveAttribute("name", "FIRST");
  await expect(first).toHaveAttribute("type", "email");
  await expect(first).toHaveAttribute("required", "");
  await expect(first).toHaveAttribute("placeholder", "First placeholder");
  await expect(firstError).toBeHidden();
  await expect(secondError).toBeHidden();

  await first.pressSequentially("invalid");
  await second.focus();
  await expect(firstError).toBeVisible();
  await expect(secondError).toBeHidden();
  await expect(first).toHaveAccessibleDescription("First hint First error");

  await page.getByRole("button", { name: "Change hint" }).click();
  await expect(first).toHaveAccessibleDescription("Second hint First error");
  await first.fill("reader@example.com");
  await second.focus();
  await expect(firstError).toBeHidden();
  await expect(secondError).toBeHidden();
});
