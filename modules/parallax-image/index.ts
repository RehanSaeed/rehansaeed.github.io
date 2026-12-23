import { defineNuxtModule } from "nuxt/kit";
import { deferParallaxAssets, isMcpServerModule } from "./assets";

export default defineNuxtModule({
  meta: { name: "parallax-image" },
  setup(_options, nuxt) {
    let files = new Set<string>();
    nuxt.hook("vite:extendConfig", (config, { isClient }) => {
      if (!isClient || nuxt.options.dev) {
        return;
      }
      if (!config.plugins) {
        throw new Error("Cannot check client modules without Vite plugins.");
      }
      config.plugins.push({
        name: "parallax-image:check-client-modules",
        generateBundle(_options, bundle) {
          for (const output of Object.values(bundle)) {
            if (output.type !== "chunk") {
              continue;
            }
            for (const [id, module] of Object.entries(output.modules)) {
              if (module.renderedLength > 0 && isMcpServerModule(id)) {
                this.error(
                  `MCP server module was included in a client chunk: ${id}`,
                );
              }
            }
          }
        },
      });
    });
    nuxt.hook("build:manifest", (manifest) => {
      files = deferParallaxAssets(manifest);
      if (!nuxt.options.dev && files.size === 0) {
        throw new Error(
          "Could not identify the deferred parallax build assets.",
        );
      }
    });
    nuxt.hook("pwa:beforeBuildServiceWorker", (options) => {
      const directory = nuxt.options.app.buildAssetsDir.replace(/^\/|\/$/g, "");
      options.generateSW.manifestTransforms = [
        ...(options.generateSW.manifestTransforms ?? []),
        (entries) => ({
          manifest: entries.filter(
            (entry) =>
              !entry.url.startsWith(`${directory}/`) ||
              !files.has(entry.url.slice(directory.length + 1)),
          ),
          warnings: [],
        }),
      ];
    });
  },
});
