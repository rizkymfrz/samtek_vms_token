import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BLOCK_PLACEHOLDERS,
  detailNames,
  detailPlaceholder,
  insertAt,
} from "../../features/actions/lib/placeholders.ts";

test("a placeholder replaces the selection and moves the cursor after it", () => {
  assert.deepEqual(insertAt("Hello !", "{{camera}}", 6, 6), {
    text: "Hello {{camera}}!",
    cursor: 16,
  });
  assert.equal(insertAt("abcdef", "X", 1, 4).text, "aXef");
});

test("a condition leaves the cursor between its tags", () => {
  const high = BLOCK_PLACEHOLDERS.find((item) => item.name === "isHighRisk");
  const next = insertAt("", high.snippet, 0, 0, high.cursorBack);
  assert.equal(next.text, "{{#if isHighRisk}}{{/if}}");
  assert.equal(next.text.slice(next.cursor), "{{/if}}");
});

test("the detail names merge the built-in ones with the announced ones", () => {
  const events = new Map([
    ["a", [{ kind: "x", fields: [{ name: "plate_number", type: "string" }] }]],
    ["b", [{ kind: "y", fields: [{ name: "stay_seconds", type: "integer" }] }]],
  ]);
  assert.deepEqual(detailNames(events), [
    "stay_seconds",
    "direction",
    "plate_number",
  ]);
  assert.equal(
    detailPlaceholder("plate_number").snippet,
    "{{detail.plate_number}}",
  );
});
