import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LOCAL_TARGET,
  recordingDraftSchema,
  toRecordingDraft,
  toRecordingPayload,
} from "../../features/cameras/lib/edit-recording.ts";
import { isRecordingOn } from "../../lib/api/recording-remote.ts";

test("a camera without a remote setting records locally", () => {
  assert.deepEqual(toRecordingDraft(null), {
    destination: LOCAL_TARGET,
    channel: "",
  });
  assert.deepEqual(toRecordingDraft(undefined), {
    destination: LOCAL_TARGET,
    channel: "",
  });
  assert.deepEqual(toRecordingDraft({ nvrId: "7", channel: 5 }), {
    destination: "7",
    channel: "5",
  });
  assert.deepEqual(toRecordingDraft({ nvrId: "7", channel: null }), {
    destination: "7",
    channel: "",
  });
});

test("recording is on for the edge flag or an NVR", () => {
  assert.equal(isRecordingOn(true, null), true);
  assert.equal(isRecordingOn(false, { nvrId: "7", channel: null }), true);
  assert.equal(isRecordingOn(false, null), false);
  assert.equal(isRecordingOn(false, undefined), false);
});

test("the payload never sets the edge flag and an NVR together", () => {
  assert.deepEqual(
    toRecordingPayload(false, { destination: "7", channel: "5" }),
    {
      isRecordingEnabled: false,
      recordingRemote: null,
    },
  );
  assert.deepEqual(
    toRecordingPayload(true, { destination: LOCAL_TARGET, channel: "" }),
    { isRecordingEnabled: true, recordingRemote: null },
  );
  assert.deepEqual(
    toRecordingPayload(true, { destination: "7", channel: "5" }),
    {
      isRecordingEnabled: false,
      recordingRemote: { nvrId: "7", channel: 5 },
    },
  );
  assert.deepEqual(
    toRecordingPayload(true, { destination: "7", channel: " " }),
    {
      isRecordingEnabled: false,
      recordingRemote: { nvrId: "7", channel: undefined },
    },
  );
});

test("the channel is blank or between 1 and 256 for an NVR", () => {
  const ok = (draft) => recordingDraftSchema.safeParse(draft).success;
  assert.equal(ok({ destination: "7", channel: "" }), true);
  assert.equal(ok({ destination: "7", channel: "256" }), true);
  assert.equal(ok({ destination: "7", channel: "0" }), false);
  assert.equal(ok({ destination: "7", channel: "257" }), false);
  assert.equal(ok({ destination: "7", channel: "a" }), false);
  assert.equal(ok({ destination: LOCAL_TARGET, channel: "a" }), true);
});

const camera = (overrides = {}) => ({
  id: "10",
  edgeServerId: "1",
  name: "Gate",
  isEnabled: true,
  sourceMain: "rtsp://10.0.0.10/stream1",
  sourceSub: null,
  sourceThird: null,
  analyticId: null,
  isRecordingEnabled: false,
  recordingRemote: null,
  applyStatus: null,
  applyError: null,
  ...overrides,
});

test("a camera on an NVR is a draft with the recording on", async () => {
  const { toDraft } = await import("../../features/cameras/lib/edit-camera.ts");
  const draft = toDraft(
    camera({
      isRecordingEnabled: true,
      recordingRemote: { nvrId: "7", channel: 3 },
    }),
  );
  assert.equal(draft.isRecordingEnabled, true);
  assert.deepEqual(draft.recording, { destination: "7", channel: "3" });
});

test("an unchanged camera sends no recording field", async () => {
  const { toDraft, toUpdatePayload } =
    await import("../../features/cameras/lib/edit-camera.ts");
  const original = camera({
    isRecordingEnabled: true,
    recordingRemote: { nvrId: "7", channel: null },
  });
  const patch = toUpdatePayload(toDraft(original), original);
  assert.equal(patch.isRecordingEnabled, undefined);
  assert.equal(patch.recordingRemote, undefined);
});

test("turning the recording off removes the NVR", async () => {
  const { toDraft, toUpdatePayload } =
    await import("../../features/cameras/lib/edit-camera.ts");
  const original = camera({
    isRecordingEnabled: true,
    recordingRemote: { nvrId: "7", channel: null },
  });
  const patch = toUpdatePayload(
    { ...toDraft(original), isRecordingEnabled: false },
    original,
  );
  assert.equal(patch.isRecordingEnabled, false);
  assert.equal(patch.recordingRemote, null);
});

test("moving from the edge to an NVR sends the NVR only", async () => {
  const { toDraft, toUpdatePayload } =
    await import("../../features/cameras/lib/edit-camera.ts");
  const original = camera({ isRecordingEnabled: true });
  const patch = toUpdatePayload(
    {
      ...toDraft(original),
      recording: { destination: "7", channel: "" },
    },
    original,
  );
  assert.equal(patch.isRecordingEnabled, false);
  assert.deepEqual(patch.recordingRemote, { nvrId: "7", channel: undefined });
});

test("an API without recordingRemote keeps the plain flag", async () => {
  const { toDraft, toUpdatePayload } =
    await import("../../features/cameras/lib/edit-camera.ts");
  const original = camera({ recordingRemote: undefined });
  const patch = toUpdatePayload(
    { ...toDraft(original), isRecordingEnabled: true },
    original,
  );
  assert.equal(patch.isRecordingEnabled, true);
  assert.equal(patch.recordingRemote, undefined);
});

test("a new camera on an NVR is created with recordingRemote", async () => {
  const { emptyDraft, toCreatePayload } =
    await import("../../features/cameras/lib/edit-camera.ts");
  const payload = toCreatePayload({
    ...emptyDraft([{ id: "1" }]),
    name: "Gate",
    sourceMain: "rtsp://10.0.0.10/stream1",
    isRecordingEnabled: true,
    recording: { destination: "7", channel: "4" },
  });
  assert.equal(payload.isRecordingEnabled, false);
  assert.deepEqual(payload.recordingRemote, { nvrId: "7", channel: 4 });
});

test("the draft has no target key, which react-hook-form reads as an event", () => {
  for (const draft of [
    toRecordingDraft(null),
    toRecordingDraft({ nvrId: "7", channel: 1 }),
  ]) {
    assert.equal("target" in draft, false);
    assert.equal("currentTarget" in draft, false);
  }
});
