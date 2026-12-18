import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const findRuntimeFiles = async () => {
  const directory = join("dist", "_nuxt");
  const files = (await readdir(directory)).filter((file) =>
    file.endsWith(".js"),
  );
  const runtimeFiles: string[] = [];
  for (const file of files) {
    const source = await readFile(join(directory, file), "utf8");
    if (source.includes("[img-auto-parallax]")) {
      runtimeFiles.push(file);
    }
  }
  return runtimeFiles;
};

test("the built parallax runtime is not precached or preloaded", async ({
  request,
}) => {
  const runtimeFiles = await findRuntimeFiles();
  expect(runtimeFiles.length).toBeGreaterThan(0);
  const worker = await readFile(join("dist", "service-worker.js"), "utf8");
  const home = await request.get("/");
  const preview = await request.get("/parallax-preview/");
  expect(home.ok()).toBe(true);
  expect(preview.ok()).toBe(true);
  const pages = [await home.text(), await preview.text()];
  for (const file of runtimeFiles) {
    expect(worker).not.toContain(`_nuxt/${file}`);
    for (const page of pages) {
      expect(page).not.toContain(`_nuxt/${file}`);
    }
  }
});
