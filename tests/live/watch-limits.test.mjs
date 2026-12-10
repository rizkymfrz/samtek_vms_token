import assert from "node:assert/strict";
import { test } from "node:test";
import { watchLimits } from "../../features/live/lib/watch-limits.ts";

test("a live stream gives up on the first frame after 8 seconds", () => {
  assert.deepEqual(watchLimits(false, false), {
    firstFrameMs: 8000,
    stallMs: 4000,
  });
});

test("a seamless stream notices a stall after 1.5 seconds", () => {
  assert.equal(watchLimits(true, false).stallMs, 1500);
});

test("a remote stream outlasts the keyframe gap of an NVR", () => {
  const { firstFrameMs, stallMs } = watchLimits(true, true);
  assert.ok(firstFrameMs >= 30_000);
  assert.ok(stallMs >= 15_000);
});
