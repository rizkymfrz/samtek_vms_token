import assert from "node:assert/strict";
import { test } from "node:test";
import { remoteLine } from "../../features/camera-detail/lib/remote-status.ts";

const remote = (channelState, extra = {}) => ({
  nvrId: "7",
  channelState,
  channel: null,
  reason: null,
  ...extra,
});

test("no status, or the status of another NVR, shows nothing", () => {
  assert.equal(remoteLine(null, "7"), null);
  assert.equal(remoteLine(remote("mapped", { channel: 2 }), "8"), null);
});

test("a mapped camera names its channel", () => {
  assert.deepEqual(remoteLine(remote("mapped", { channel: 2 }), "7"), {
    dot: "live",
    text: "Found on channel 2 of the NVR.",
  });
});

test("a camera the edge cannot place asks for a channel", () => {
  const line = remoteLine(
    remote("not_found", { reason: "no_channel_has_this_ip" }),
    "7",
  );
  assert.equal(line?.dot, "caution");
  assert.match(line?.text ?? "", /Enter the channel\.$/);
  assert.equal(remoteLine(remote("ambiguous"), "7")?.dot, "caution");
});

test("an NVR the edge cannot use is a problem with its reason", () => {
  assert.deepEqual(
    remoteLine(remote("nvr_unavailable", { reason: "nvr_disabled" }), "7"),
    { dot: "danger", text: "This NVR is disabled." },
  );
  assert.deepEqual(remoteLine(remote("nvr_unavailable"), "7"), {
    dot: "danger",
    text: "The NVR is not available.",
  });
});
