import assert from "node:assert/strict";
import { test } from "node:test";
import { toRow } from "../../features/camera-events/lib/event-row.ts";
import {
  countByCamera,
  DEFAULT_FILTERS,
  filterEvents,
  isFiltered,
} from "../../features/camera-events/lib/filter-events.ts";
import {
  addEvent,
  mergeEvents,
} from "../../features/camera-events/lib/merge-events.ts";

const NOW = Date.parse("2026-12-18T04:00:00.000Z");

const event = (id, at, patch = {}) =>
  toRow("edge-1", "Edge one", {
    event_id: id,
    device_id: "cam-1",
    occurred_at: new Date(at).toISOString(),
    kind: "video_source_motion_alarm",
    topic: "tns1:VideoSource/MotionAlarm",
    operation: "changed",
    data: { IsMotion: "true" },
    ...patch,
  });

const data = (rows) => ({
  now: NOW,
  rows,
  edges: { "edge-1": "Edge one" },
  failures: [],
});

const nameOf = (row) => (row.deviceId === "cam-2" ? "Gate" : "Lobby");

test("an event from the edge becomes a row with a stable id", () => {
  const row = event("A", NOW);
  assert.equal(row.id, "edge-1:A");
  assert.equal(row.at, NOW);
  assert.equal(row.deviceId, "cam-1");
  assert.equal(event("B", NOW, { device_id: undefined }).deviceId, null);
});

test("an event that arrives twice is kept once and the newest comes first", () => {
  const previous = data([event("A", NOW - 2000)]);
  const merged = mergeEvents(
    previous,
    data([event("A", NOW - 2000), event("B", NOW - 1000)]),
    0,
  );
  assert.deepEqual(
    merged.rows.map((row) => row.id),
    ["edge-1:B", "edge-1:A"],
  );
});

test("a live event is added and the rows before the window are dropped", () => {
  const added = addEvent(data([event("A", NOW - 5000)]), event("B", NOW));
  assert.equal(added.rows.length, 2);
  const merged = mergeEvents(added, added, NOW - 1000);
  assert.deepEqual(
    merged.rows.map((row) => row.id),
    ["edge-1:B"],
  );
});

test("the filters keep changes by default and match the window", () => {
  const rows = [
    event("A", NOW - 1000),
    event("B", NOW - 2000, { operation: "initialized" }),
    event("C", NOW - 200 * 3_600_000),
  ];
  const ids = (filters) =>
    filterEvents(rows, filters, NOW, nameOf).map((row) => row.id);
  assert.deepEqual(ids(DEFAULT_FILTERS), ["edge-1:A"]);
  assert.deepEqual(ids({ ...DEFAULT_FILTERS, state: "all" }), [
    "edge-1:A",
    "edge-1:B",
  ]);
  assert.deepEqual(ids({ ...DEFAULT_FILTERS, query: "lobby" }), ["edge-1:A"]);
  assert.deepEqual(ids({ ...DEFAULT_FILTERS, query: "nothing" }), []);
  assert.deepEqual(ids({ ...DEFAULT_FILTERS, kind: "other" }), []);
});

test("cameras are counted without their own filter and ordered by count", () => {
  const rows = [
    event("A", NOW - 1000),
    event("B", NOW - 2000),
    event("C", NOW - 3000, { device_id: "cam-2" }),
    event("D", NOW - 4000, { device_id: undefined }),
  ];
  assert.deepEqual(
    countByCamera(
      rows,
      { ...DEFAULT_FILTERS, camera: "edge-1-cam-2" },
      NOW,
      nameOf,
    ),
    [
      { key: "edge-1-cam-1", camera: "Lobby", count: 2 },
      { key: "edge-1-cam-2", camera: "Gate", count: 1 },
    ],
  );
});

test("only a changed filter counts as filtered", () => {
  assert.equal(isFiltered(DEFAULT_FILTERS), false);
  assert.equal(isFiltered({ ...DEFAULT_FILTERS, state: "all" }), true);
  assert.equal(isFiltered({ ...DEFAULT_FILTERS, query: " " }), false);
});
