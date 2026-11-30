import assert from "node:assert/strict";
import { test } from "node:test";
import { toDescriptors } from "../../features/edge-status/lib/analytic-catalog.ts";

const paramsOf = (properties) =>
  toDescriptors([{ id: "a", name: "A", params_schema: { properties } }])[0]
    .params;

test("a string with format time is a time param", () => {
  const [spec] = paramsOf({
    counting_start: { type: "string", format: "time", default: "00:00:00" },
  });
  assert.equal(spec.kind, "time");
  assert.equal(spec.fallback, "00:00:00");
});

test("an integer with the slider hint and both bounds is a range", () => {
  const [spec] = paramsOf({
    sensitivity: {
      type: "integer",
      "x-widget": "slider",
      minimum: 0,
      maximum: 100,
      default: 50,
    },
  });
  assert.equal(spec.kind, "range");
  assert.equal(spec.min, 0);
  assert.equal(spec.max, 100);
});

test("the hints are ignored when they cannot be drawn", () => {
  const [open, plain] = paramsOf({
    open: { type: "integer", "x-widget": "slider", minimum: 0 },
    plain: { type: "integer", minimum: 0, maximum: 4 },
  });
  assert.equal(open.kind, "integer");
  assert.equal(plain.kind, "integer");
});

test("list options come from the items enum", () => {
  const [spec] = paramsOf({
    labels: {
      type: "array",
      items: { type: "string", enum: ["bus", "car"] },
    },
  });
  assert.equal(spec.kind, "list");
  assert.deepEqual(spec.options, ["bus", "car"]);
});

test("title and description are kept, empty ones are dropped", () => {
  const [titled, bare] = paramsOf({
    recognized_alarm: {
      type: "boolean",
      title: "Recognized faces",
      description: "Report each recognized face.",
    },
    other: { type: "boolean", title: "" },
  });
  assert.equal(titled.title, "Recognized faces");
  assert.equal(titled.description, "Report each recognized face.");
  assert.equal(bare.title, null);
  assert.equal(bare.description, null);
});
