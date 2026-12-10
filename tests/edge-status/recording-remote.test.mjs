import assert from "node:assert/strict";
import { test } from "node:test";
import { recordingStatusSchema } from "../../features/edge-status/schemas/edge-message.ts";

const message = (device) => ({
  type: "recording.status",
  data: {
    edge_id: "edge-1",
    devices: [
      { device_id: "10", enabled: true, state: "recording", ...device },
    ],
  },
});

test("a remote device carries the mapping of its channel", () => {
  const parsed = recordingStatusSchema.parse(
    message({
      remote: { nvr_id: "7", channel_state: "mapped", channel: 5 },
    }),
  );
  assert.deepEqual(parsed.data.devices[0].remote, {
    nvr_id: "7",
    channel_state: "mapped",
    channel: 5,
  });
});

test("a device on the edge has no remote", () => {
  const parsed = recordingStatusSchema.parse(message({}));
  assert.equal(parsed.data.devices[0].remote, undefined);
});

test("an unknown channel state drops the remote, not the device", () => {
  const parsed = recordingStatusSchema.parse(
    message({ remote: { nvr_id: "7", channel_state: "something_new" } }),
  );
  assert.equal(parsed.data.devices[0].remote, undefined);
  assert.equal(parsed.data.devices[0].device_id, "10");
});
