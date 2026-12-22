import assert from "node:assert/strict";
import { test } from "node:test";
import { cameraEventsLine } from "../../features/camera-detail/lib/camera-events-status.ts";
import {
  cameraEventsDraftSchema,
  OFF_CAMERA_EVENTS,
  toCameraEventsDraft,
  toCameraEventsPayload,
} from "../../features/camera-detail/lib/edit-camera-events.ts";

const on = { ...OFF_CAMERA_EVENTS, isOn: true };

const issues = (draft) => {
  const result = cameraEventsDraftSchema.safeParse(draft);
  return result.success
    ? []
    : result.error.issues.map((i) => `${i.path[0]}: ${i.message}`);
};

test("events that are off are never validated", () => {
  assert.deepEqual(issues({ ...OFF_CAMERA_EVENTS, port: 0 }), []);
});

test("the port of a camera must be from 1 to 65535", () => {
  assert.deepEqual(issues(on), []);
  assert.deepEqual(issues({ ...on, port: 0 }), [
    "port: Enter a port from 1 to 65535.",
  ]);
  assert.deepEqual(issues({ ...on, port: Number.NaN }), [
    "port: Enter a port from 1 to 65535.",
  ]);
  assert.deepEqual(issues({ ...on, origin: "nvr", port: 0 }), []);
});

test("topics must not hold spaces, bars or stars", () => {
  assert.deepEqual(
    issues({ ...on, topics: ["tns1:VideoSource/MotionAlarm"] }),
    [],
  );
  assert.equal(issues({ ...on, topics: ["a b"] }).length, 1);
  assert.equal(issues({ ...on, topics: ["a|b"] }).length, 1);
  assert.equal(issues({ ...on, topics: ["a*"] }).length, 1);
});

test("kept topics must be among the topics to read", () => {
  const motion = "tns1:VideoSource/MotionAlarm";
  assert.deepEqual(issues({ ...on, store: [motion] }), []);
  assert.deepEqual(issues({ ...on, topics: [motion], store: [motion] }), []);
  assert.deepEqual(
    issues({ ...on, topics: [motion], store: ["tns1:VideoSource/*"] }),
    [],
  );
  assert.deepEqual(
    issues({ ...on, topics: [motion], store: ["tns1:RuleEngine/*"] }),
    ["store: Stored topics must be among the topics to read."],
  );
});

test("the payload leaves out what the edge server defaults", () => {
  assert.deepEqual(toCameraEventsPayload(on), {
    isEnabled: true,
    origin: "camera",
    feed: undefined,
    port: 80,
    topics: undefined,
    store: undefined,
  });
  assert.deepEqual(
    toCameraEventsPayload({
      ...on,
      origin: "nvr",
      topics: ["t"],
      store: ["t"],
    }),
    {
      isEnabled: true,
      origin: "nvr",
      feed: undefined,
      port: undefined,
      topics: ["t"],
      store: ["t"],
    },
  );
});

test("a saved setting becomes a draft and none becomes off", () => {
  assert.deepEqual(toCameraEventsDraft(undefined), OFF_CAMERA_EVENTS);
  assert.deepEqual(toCameraEventsDraft(null), OFF_CAMERA_EVENTS);
  assert.deepEqual(
    toCameraEventsDraft({
      isEnabled: true,
      origin: "nvr",
      feed: "pull",
      port: null,
      topics: ["t"],
      store: [],
    }),
    {
      isOn: true,
      origin: "nvr",
      feed: "pull",
      port: 80,
      topics: ["t"],
      store: [],
    },
  );
});

test("the metadata feed has no port and is sent only for a camera", () => {
  const metadata = { ...on, feed: "metadata" };
  assert.deepEqual(issues({ ...metadata, port: 0 }), []);
  assert.deepEqual(toCameraEventsPayload(metadata), {
    isEnabled: true,
    origin: "camera",
    feed: "metadata",
    port: undefined,
    topics: undefined,
    store: undefined,
  });
  assert.equal(
    toCameraEventsPayload({ ...metadata, origin: "nvr" }).feed,
    undefined,
  );
});

test("the status line follows the edge state", () => {
  assert.equal(cameraEventsLine(null), null);
  const status = { reason: null, since: 0 };
  assert.equal(
    cameraEventsLine({ ...status, status: "connected" }).dot,
    "live",
  );
  assert.equal(
    cameraEventsLine({ ...status, status: "connecting" }).dot,
    "caution",
  );
  assert.deepEqual(
    cameraEventsLine({ status: "error", reason: "no_host", since: 0 }),
    { dot: "danger", text: "The main stream has no address." },
  );
  assert.equal(
    cameraEventsLine({ status: "error", reason: "weird", since: 0 }).text,
    "The events cannot be read right now.",
  );
});
