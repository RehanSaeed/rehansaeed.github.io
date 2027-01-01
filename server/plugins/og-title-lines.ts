import type { Node, Renderer } from "@takumi-rs/core";
import type { OgImageRenderEventContext } from "nuxt-og-image";
import {
  createOgTitleRenderer,
  fitOgTitleLines,
} from "../utils/og-title-lines";

declare module "nitropack" {
  interface NitroRuntimeHooks {
    "nuxt-og-image:takumi:nodes": (
      nodes: Node,
      context: OgImageRenderEventContext,
    ) => void | Promise<void>;
  }
}

export default defineNitroPlugin((nitro) => {
  let renderer: Promise<Renderer> | undefined;
  nitro.hooks.hook("nuxt-og-image:takumi:nodes", async (nodes, context) => {
    if (context.options.component !== "BlogTakumi") {
      return;
    }
    renderer ??= createOgTitleRenderer((key) =>
      useStorage("assets:og-font").getItemRaw<Uint8Array>(key),
    );
    await fitOgTitleLines(nodes, await renderer);
  });
});
