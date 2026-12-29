import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCsp } from "./pages.mts";

const blockedPolicy =
    "default-src 'self'; script-src 'self' 'unsafe-inline'; connect-src 'self' https://tiles.openfreemap.org https://get.geojs.io; worker-src 'self'";
const permittedPolicy = blockedPolicy.replace(
    "script-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval'",
);

await test("hosting preflight rejects the policy that removes Nuxt Content articles during hydration", () => {
    assert.throws(() => {
        checkCsp([blockedPolicy]);
    }, /SQLite WebAssembly.*'wasm-unsafe-eval'/);
    assert.doesNotThrow(() => {
        checkCsp([permittedPolicy]);
    });
    assert.throws(() => {
        checkCsp([permittedPolicy, blockedPolicy]);
    }, /SQLite WebAssembly/);
});

await test("WebAssembly uses script-src with default-src fallback, not script-src-elem", () => {
    const fallbackPolicy = blockedPolicy.replace(
        "script-src 'self' 'unsafe-inline'; ",
        "",
    );
    assert.throws(() => {
        checkCsp([fallbackPolicy]);
    }, /SQLite WebAssembly/);
    assert.doesNotThrow(() => {
        checkCsp([
            fallbackPolicy.replace(
                "default-src 'self'",
                "default-src 'self' 'wasm-unsafe-eval'",
            ),
        ]);
    });
    assert.throws(() => {
        checkCsp([
            `${blockedPolicy}; script-src-elem 'self' 'wasm-unsafe-eval'`,
        ]);
    }, /SQLite WebAssembly/);
    assert.throws(() => {
        checkCsp([
            blockedPolicy.replace(
                "default-src 'self'",
                "default-src 'self' 'wasm-unsafe-eval'",
            ),
        ]);
    }, /SQLite WebAssembly/);
});

await test("preflight permits unrestricted compilation without requiring a weaker hosting policy", () => {
    assert.doesNotThrow(() => {
        checkCsp([]);
    });
    assert.doesNotThrow(() => {
        checkCsp(["connect-src *; worker-src 'self'"]);
    });
    assert.doesNotThrow(() => {
        checkCsp([
            permittedPolicy.replace("'wasm-unsafe-eval'", "'unsafe-eval'"),
        ]);
    });
});
