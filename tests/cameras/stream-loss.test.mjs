import assert from "node:assert/strict";
import { test } from "node:test";
import {
  lossNotices,
  newlyLost,
  noticeText,
} from "../../features/cameras/lib/stream-loss.ts";

const cam = (id, serverId = "s1") => ({
  id,
  name: `Cam ${id}`,
  serverId,
  serverName: `Server ${serverId}`,
});

test("newlyLost keeps only cameras not already lost", () => {
  const current = new Map([
    ["a", cam("a")],
    ["b", cam("b")],
  ]);
  assert.deepEqual(
    newlyLost(new Set(["a"]), current).map((c) => c.id),
    ["b"],
  );
});

test("fewer than three cameras on a server get one notice each", () => {
  const notices = lossNotices([cam("a"), cam("b")]);
  assert.deepEqual(
    notices.map((n) => [n.kind, n.id]),
    [
      ["camera", "stream-loss-a"],
      ["camera", "stream-loss-b"],
    ],
  );
});

test("three cameras on one server collapse into one group notice", () => {
  const notices = lossNotices([cam("a"), cam("b"), cam("c"), cam("d", "s2")]);
  assert.deepEqual(
    notices.map((n) => [n.kind, n.id]),
    [
      ["group", "stream-loss-group-s1"],
      ["camera", "stream-loss-d"],
    ],
  );
});

test("notice text follows the ui-text wording", () => {
  assert.deepEqual(noticeText(lossNotices([cam("a")])[0]), {
    title: "Camera stream lost",
    description: "Cam a on Server s1 has no stream.",
  });
  assert.deepEqual(noticeText(lossNotices([cam("a"), cam("b"), cam("c")])[0]), {
    title: "Several camera streams lost",
    description: "3 cameras on Server s1 have no stream.",
  });
});
