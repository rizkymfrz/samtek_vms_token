import assert from "node:assert/strict";
import { test } from "node:test";
import {
  mergeEvents,
  toDescriptors,
} from "../../features/edge-status/lib/analytic-catalog.ts";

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

test("event_schemas keep scalar detail fields only", () => {
  const [descriptor] = toDescriptors([
    {
      id: "ppe_enforcement",
      name: "PPE",
      event_schemas: {
        ppe_missing: {
          properties: {
            count: { type: "integer" },
            plate_number: { type: "string" },
            missing_items: { type: "array" },
            box: { type: "object" },
            "bad name": { type: "string" },
          },
        },
      },
    },
  ]);
  assert.deepEqual(descriptor.events, [
    {
      kind: "ppe_missing",
      fields: [
        { name: "count", type: "integer" },
        { name: "plate_number", type: "string" },
      ],
    },
  ]);
});

test("events of several edges are merged, the first type wins", () => {
  const edge = (type, extra) => [
    {
      id: "a",
      name: "A",
      supportsSearchIndex: false,
      params: [],
      events: [{ kind: "k", fields: [{ name: "x", type }, ...extra] }],
    },
  ];
  const merged = mergeEvents([
    edge("string", []),
    edge("integer", [{ name: "y", type: "number" }]),
  ]);
  assert.deepEqual(merged.get("a"), [
    {
      kind: "k",
      fields: [
        { name: "x", type: "string" },
        { name: "y", type: "number" },
      ],
    },
  ]);
});
