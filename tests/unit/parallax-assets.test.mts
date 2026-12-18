import assert from "node:assert/strict";
import { test } from "node:test";
import type { NuxtManifest } from "@nuxt/schema";
import {
    deferParallaxAssets,
    isMcpServerModule,
} from "../../modules/parallax-image/assets.ts";

void test("identifies emitted MCP server modules on POSIX and Windows", () => {
    assert.equal(
        isMcpServerModule(
            "/repo/node_modules/vgpu/node_modules/@modelcontextprotocol/server/dist/mcp.mjs",
        ),
        true,
    );
    assert.equal(
        isMcpServerModule(
            "C:\\repo\\node_modules\\@modelcontextprotocol\\server\\dist\\mcp.mjs",
        ),
        true,
    );
    assert.equal(
        isMcpServerModule("/repo/node_modules/vgpu/dist/index.js"),
        false,
    );
});

void test("parallax assets are deferred without removing shared app resources", () => {
    const manifest: NuxtManifest = {
        "app/pages/parallax-preview.vue": {
            file: "page.js",
            dynamicImports: ["node_modules/img-auto-parallax/dist/define.mjs"],
            imports: ["shared"],
            preload: true,
        },
        "app/pages/about.vue": {
            file: "about.js",
            imports: ["shared"],
            preload: true,
        },
        "node_modules/img-auto-parallax/dist/define.mjs": {
            file: "define.js",
            imports: ["engine", "shared"],
            prefetch: true,
            preload: true,
        },
        engine: {
            file: "engine.js",
            dynamicImports: ["runtime"],
            assets: ["engine.wasm"],
            prefetch: true,
            preload: true,
        },
        runtime: { file: "runtime.js", prefetch: true, preload: true },
        shared: { file: "shared.js", prefetch: true, preload: true },
    };
    assert.deepEqual(
        [...deferParallaxAssets(manifest)].sort(),
        ["define.js", "engine.js", "engine.wasm", "runtime.js"].sort(),
    );
    assert.equal(manifest.engine!.preload, false);
    assert.equal(manifest.runtime!.prefetch, false);
    assert.equal(manifest.shared!.preload, true);
    assert.equal(manifest["app/pages/parallax-preview.vue"]!.preload, true);
});

void test("Windows source paths are recognised and shared assets stay cached", () => {
    const manifest: NuxtManifest = {
        renderer: {
            src: "C:\\repo\\node_modules\\img-auto-parallax\\dist\\define.mjs",
            file: "renderer.js",
            css: ["shared.css"],
        },
        other: { file: "other.js", css: ["shared.css"] },
    };
    assert.deepEqual([...deferParallaxAssets(manifest)], ["renderer.js"]);
});
