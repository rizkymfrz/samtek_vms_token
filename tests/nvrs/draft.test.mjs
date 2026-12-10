import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emptyDraft,
  nvrDraftSchema,
  toCreatePayload,
  toDraft,
  toUpdatePayload,
} from "../../features/nvrs/lib/edit-nvr.ts";

const valid = {
  ...emptyDraft(),
  serverId: "1",
  name: "NVR Gudang",
  host: "192.168.77.6",
};

const messages = (draft, editing = false) => {
  const result = nvrDraftSchema(editing).safeParse(draft);
  return result.success ? [] : result.error.issues.map((i) => i.message);
};

const record = {
  id: "7",
  edgeServerId: "1",
  name: "NVR Gudang",
  isEnabled: true,
  host: "192.168.77.6",
  port: 80,
  username: "admin",
  hasPassword: true,
  timeZone: "Asia/Jakarta",
  maxChannels: 64,
  applyStatus: null,
  applyError: null,
  createdAt: "2026-12-10T00:00:00.000Z",
};

test("a new NVR needs an edge server", () => {
  assert.deepEqual(messages({ ...valid, serverId: null }), [
    "Edge server is required.",
  ]);
  assert.deepEqual(messages({ ...valid, serverId: null }, true), []);
});

test("the address must be an IPv4 address", () => {
  assert.deepEqual(messages({ ...valid, host: "nvr.local" }), [
    "Enter an IPv4 address, e.g. 192.168.77.6.",
  ]);
});

test("port and channels stay in range", () => {
  assert.deepEqual(messages({ ...valid, port: "70000" }), [
    "Port must be between 1 and 65535.",
  ]);
  assert.deepEqual(messages({ ...valid, maxChannels: "257" }), [
    "Channels must be between 1 and 256.",
  ]);
  assert.deepEqual(messages({ ...valid, maxChannels: "0" }), [
    "Channels must be between 1 and 256.",
  ]);
});

test("a create payload drops the empty optional fields", () => {
  const payload = toCreatePayload(valid);
  assert.equal(payload.username, undefined);
  assert.equal(payload.password, undefined);
  assert.equal(payload.timeZone, undefined);
  assert.equal(payload.maxChannels, 64);
});

test("an update payload only carries what changed", () => {
  const same = toUpdatePayload(toDraft(record), record);
  assert.deepEqual(Object.values(same), Array(8).fill(undefined));
  const cleared = toUpdatePayload(
    { ...toDraft(record), username: "", timeZone: "", password: "x" },
    record,
  );
  assert.equal(cleared.username, null);
  assert.equal(cleared.timeZone, null);
  assert.equal(cleared.password, "x");
});
