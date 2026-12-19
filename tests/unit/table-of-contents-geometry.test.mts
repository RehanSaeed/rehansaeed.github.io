import assert from "node:assert/strict";
import test from "node:test";
import {
    circuitPoints,
    createBackgrounds,
    createCircuit,
    measureRows,
} from "../../app/utils/table-of-contents-geometry.ts";

const createRect = (
    left: number,
    top: number,
    width: number,
    height: number,
): DOMRect =>
    ({
        left,
        top,
        right: left + width,
        bottom: top + height,
        width,
        height,
    }) as DOMRect;

const rootRect = createRect(100, 50, 200, 300);
const links = [
    {
        bounds: createRect(110, 60, 80, 20),
        id: "alpha",
    },
    {
        bounds: createRect(130, 90, 80, 20),
        id: "beta",
    },
    {
        bounds: createRect(110, 120, 80, 20),
        id: "gamma",
    },
].map(
    ({ bounds, id }) =>
        ({
            getAttribute: (name: string) => (name === "href" ? `#${id}` : null),
            getBoundingClientRect: () => bounds,
        }) as HTMLElement,
);

void test("Link measurements account for nesting in left-to-right and right-to-left layouts", () => {
    const summarize = (rtl: boolean) =>
        measureRows(links, rootRect, 2, rtl).map(({ id, top, bottom, x }) => ({
            id,
            top,
            bottom,
            x,
        }));

    assert.deepEqual(summarize(false), [
        { id: "alpha", top: 10, bottom: 30, x: 2 },
        { id: "beta", top: 40, bottom: 60, x: 22 },
        { id: "gamma", top: 70, bottom: 90, x: 2 },
    ]);
    assert.deepEqual(summarize(true), [
        { id: "alpha", top: 10, bottom: 30, x: 2 },
        { id: "beta", top: 40, bottom: 60, x: -18 },
        { id: "gamma", top: 70, bottom: 90, x: 2 },
    ]);
});

void test("Circuit points bend at each change in link depth", () => {
    const rows = measureRows(links, rootRect, 2, false);

    assert.deepEqual(circuitPoints(rows, 8), [
        { x: 2, y: 10 },
        { x: 2, y: 22 },
        { x: 22, y: 48 },
        { x: 22, y: 52 },
        { x: 2, y: 78 },
        { x: 2, y: 90 },
    ]);
});

void test("Circuit paths stay straight without a bend radius and curve around nested links", () => {
    const straight = createCircuit(
        [
            { x: 2, y: 10 },
            { x: 2, y: 30 },
        ],
        0,
    );
    assert.equal(straight.path, "M 2 10 L 2 30");
    assert.equal(straight.segments.length, 1);

    const rows = measureRows(links, rootRect, 2, false);
    const nested = createCircuit(circuitPoints(rows, 8), 4);
    assert.match(nested.path, / Q /);
    assert.ok(nested.segments.some((segment) => segment.control));
});

void test("Highlight paths are keyed to links and use measured bounds in both directions", () => {
    const rows = measureRows(links, rootRect, 2, false);
    const circuit = createCircuit(circuitPoints(rows, 8), 4);
    const backgrounds = createBackgrounds(
        rows,
        circuit.segments,
        rootRect,
        2,
        4,
        false,
    );

    assert.deepEqual(Object.keys(backgrounds), ["alpha", "beta", "gamma"]);
    assert.equal(backgrounds.alpha?.bounds, "10 10 80 20");
    assert.equal(backgrounds.beta.bounds, "10 40 100 20");
    assert.match(backgrounds.beta.path, / Q /);
    assert.match(backgrounds.beta.path, / Z$/);

    const rtlRows = measureRows(links, rootRect, 2, true);
    const rtlCircuit = createCircuit(circuitPoints(rtlRows, 8), 4);
    const rtlBackgrounds = createBackgrounds(
        rtlRows,
        rtlCircuit.segments,
        rootRect,
        2,
        4,
        true,
    );
    assert.equal(rtlBackgrounds.beta.bounds, "30 40 60 20");
});
