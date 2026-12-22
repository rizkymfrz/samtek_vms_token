import assert from "node:assert/strict";
import { test } from "node:test";
import {
  nextLive,
  withLive,
} from "../../features/storage/lib/live-progress.ts";
import {
  formatEta,
  progressPercent,
  speedText,
} from "../../features/storage/lib/progress-text.ts";

const live = {
  state: "running",
  plannedFiles: 10,
  plannedBytes: 1000,
  copiedFiles: 4,
  copiedBytes: 400,
  bytesPerSecond: 100,
  etaSeconds: 6,
};

test("a running message is kept and any other state clears it", () => {
  const kept = nextLive({}, "a", live);
  assert.equal(kept.a.copiedBytes, 400);
  assert.deepEqual(nextLive(kept, "a", { ...live, state: "idle" }), {});
  assert.deepEqual(nextLive(kept, "a", null), {});
  const empty = {};
  assert.equal(nextLive(empty, "a", null), empty);
});

test("live progress overlays the report of the same server only", () => {
  const report = { state: "idle", copiedFiles: 0, copiedBytes: 0 };
  const servers = [
    { id: "a", report },
    { id: "b", report },
  ];
  const [a, b] = withLive(servers, { a: live });
  assert.equal(a.report.state, "running");
  assert.equal(a.report.copiedBytes, 400);
  assert.equal(a.report.progress.plannedBytes, 1000);
  assert.equal(b, servers[1]);
});

test("progress text", () => {
  assert.equal(progressPercent(400, 1000), 40);
  assert.equal(progressPercent(5, 0), 0);
  assert.equal(progressPercent(2000, 1000), 100);
  assert.equal(formatEta(0.2), "1s");
  assert.equal(formatEta(45), "45s");
  assert.equal(formatEta(805), "14m");
  assert.equal(formatEta(3900), "1h 5m");
  assert.equal(
    speedText({
      plannedFiles: 1,
      plannedBytes: 1,
      bytesPerSecond: 0,
      etaSeconds: null,
    }),
    "",
  );
});
