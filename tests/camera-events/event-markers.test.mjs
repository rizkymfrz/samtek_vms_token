import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ALL_EVENTS,
  eventMarkers,
  markerRows,
} from "../../features/camera-events/lib/event-markers.ts";
import { toRow } from "../../features/camera-events/lib/event-row.ts";

const event = (id, patch = {}) =>
  toRow("edge-1", "Edge one", {
    event_id: id,
    device_id: "cam-1",
    occurred_at: "2026-12-18T04:00:00.000Z",
    kind: "video_source_motion_alarm",
    topic: "tns1:VideoSource/MotionAlarm",
    operation: "changed",
    data: {},
    ...patch,
  });

const nameOf = (row) => (row.deviceId === "cam-2" ? "Gate" : "Lobby");

test("only changes of the shown cameras become marker rows", () => {
  const rows = [
    event("A"),
    event("B", { operation: "initialized" }),
    event("C", { device_id: "cam-2" }),
    event("D", { device_id: undefined }),
  ];
  assert.deepEqual(
    markerRows(rows, ["Lobby"], nameOf).map((row) => row.id),
    ["edge-1:A"],
  );
  assert.deepEqual(
    markerRows(rows, ["Lobby", "Gate"], nameOf).map((row) => row.id),
    ["edge-1:A", "edge-1:C"],
  );
});

test("the filter lists the kinds present and a gone kind falls back to all", () => {
  const rows = [
    event("A"),
    event("B", { kind: "rule_engine_tamper_detector_tamper" }),
  ];
  const all = eventMarkers(rows, ALL_EVENTS);
  assert.deepEqual(
    all.items.map((item) => item.label),
    ["All camera events", "Motion", "Tamper"],
  );
  assert.equal(all.markers.length, 2);
  const tamper = eventMarkers(rows, "rule_engine_tamper_detector_tamper");
  assert.deepEqual(
    tamper.markers.map((marker) => marker.label),
    ["Tamper"],
  );
  assert.equal(eventMarkers(rows, "gone").value, ALL_EVENTS);
});
