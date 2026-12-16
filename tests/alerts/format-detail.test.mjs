import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDetailValue } from "../../features/alerts/lib/format-detail.ts";

test("a ratio between 0 and 1 becomes a percentage", () => {
  assert.equal(
    formatDetailValue("clip_confidence", 0.9993849396705627),
    "99.9%",
  );
  assert.equal(
    formatDetailValue("clip_confidence", "0.9993849396705627"),
    "99.9%",
  );
  assert.equal(formatDetailValue("anything", 0.87), "87%");
  assert.equal(formatDetailValue("anything", 0.875), "87.5%");
  assert.equal(formatDetailValue("anything", 0.001), "0.1%");
});

test("a confidence-like key is a percentage even at the ends", () => {
  assert.equal(formatDetailValue("score", 1), "100%");
  assert.equal(formatDetailValue("similarity", "1"), "100%");
  assert.equal(formatDetailValue("confidence", 0), "0%");
});

test("a value above 1 on a confidence key is left as it is", () => {
  assert.equal(formatDetailValue("confidence", 87.5), "87.5");
  assert.equal(formatDetailValue("score", 87), "87");
});

test("other decimals are rounded and integers stay as they are", () => {
  assert.equal(formatDetailValue("speed", 72.456), "72.46");
  assert.equal(formatDetailValue("speed", "72.4"), "72.4");
  assert.equal(formatDetailValue("stay_seconds", 42), "42");
  assert.equal(formatDetailValue("stay_seconds", "42"), "42");
  assert.equal(formatDetailValue("headcount", 0), "0");
});

test("text and lists are passed through", () => {
  assert.equal(formatDetailValue("plate_number", "B 1234 XY"), "B 1234 XY");
  assert.equal(formatDetailValue("plate_number", "007"), "007");
  assert.equal(formatDetailValue("flag", "true"), "true");
  assert.equal(
    formatDetailValue("missing_items", ["helmet", "vest"]),
    "helmet, vest",
  );
});

test("toRow formats the details that reach the dialog, the PDF and the Excel", async () => {
  const { toRow } = await import("../../features/alerts/lib/alarm-row.ts");
  const row = toRow(
    "1",
    { webrtcUrl: null, webrtcUrlLocal: null },
    {
      event_id: "01ABC",
      device_id: "5",
      occurred_at: "2026-01-01T03:00:00.000Z",
      title: "Cat detected",
      description: "",
      risk_level: "medium",
      analytic_id: "cat_detection",
      kind: "cat_detected",
      detail: {
        clip_confidence: 0.9993849396705627,
        speed: 72.456,
        stay_seconds: 42,
      },
    },
    new Map(),
  );
  assert.deepEqual(row.details, [
    { label: "Clip confidence", value: "99.9%" },
    { label: "Speed", value: "72.46" },
    { label: "Stay seconds", value: "42" },
  ]);
});
