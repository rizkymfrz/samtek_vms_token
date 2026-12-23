import assert from "node:assert/strict";
import { test } from "node:test";
import {
  actionDraftSchema,
  emptyDraft,
  hasChanges,
  toCreatePayload,
  toDraft,
  toUpdatePayload,
} from "../../features/actions/lib/edit-action.ts";
import {
  createActionInputSchema,
  updateActionInputSchema,
} from "../../features/actions/schemas/action.ts";

const common = {
  id: "7",
  edgeServerId: "1",
  name: "Ops webhook",
  isEnabled: true,
  headerNames: ["Authorization"],
  applyStatus: "applied",
  applyError: null,
  createdAt: "2026-12-23T03:00:00.000Z",
};

const http = {
  ...common,
  protocol: "http",
  settings: {
    method: "POST",
    url: "https://ops.example.com/hooks/{{deviceId}}",
    query: { kind: "{{kind}}" },
    bodyFormat: "json",
    bodyTemplate: null,
    includeImage: false,
    tlsVerify: true,
    maxBodyBytes: 4194304,
    timeoutSeconds: 5,
  },
};

const modbus = {
  ...common,
  protocol: "modbus_tcp",
  headerNames: [],
  settings: {
    host: "192.168.1.50",
    port: 502,
    unitId: 1,
    function: "write_single_coil",
    address: 3,
    value: true,
    pulseMs: 0,
    releaseValue: null,
    timeoutSeconds: 5,
  },
};

const messages = (draft, editing = false) => {
  const result = actionDraftSchema(editing).safeParse(draft);
  return result.success ? [] : result.error.issues.map((i) => i.message);
};

const valid = {
  ...emptyDraft(),
  serverId: "1",
  name: "Ops webhook",
  url: "https://ops.example.com/hook",
};

test("a new HTTP action needs a server, a name and an http URL", () => {
  assert.deepEqual(messages(valid), []);
  assert.ok(messages({ ...valid, serverId: null }).length > 0);
  assert.ok(messages({ ...valid, name: " " }).length > 0);
  assert.ok(messages({ ...valid, url: "ftp://x" }).length > 0);
  assert.ok(messages({ ...valid, url: "https://u:p@x.test/" }).length > 0);
});

test("a WebSocket URL needs ws or wss and no placeholder", () => {
  const draft = { ...valid, protocol: "websocket" };
  assert.ok(messages(draft).length > 0);
  assert.deepEqual(messages({ ...draft, url: "wss://x.test/a" }), []);
  assert.ok(messages({ ...draft, url: "wss://x.test/{{kind}}" }).length > 0);
});

test("headers and query are one entry per line", () => {
  assert.ok(messages({ ...valid, headers: "no separator" }).length > 0);
  assert.ok(messages({ ...valid, query: "novalue" }).length > 0);
  assert.deepEqual(
    messages({ ...valid, headers: "Authorization: Bearer a:b", query: "a=1" }),
    [],
  );
});

test("a Modbus register value must be a whole number up to 65535", () => {
  const draft = {
    ...emptyDraft(),
    serverId: "1",
    name: "Siren",
    protocol: "modbus_tcp",
    host: "10.0.0.2",
    function: "write_single_register",
    value: "70000",
  };
  assert.ok(messages(draft).length > 0);
  assert.deepEqual(messages({ ...draft, value: "65535" }), []);
  assert.ok(messages({ ...draft, host: "10.0.0.2/x", value: "1" }).length > 0);
});

test("the create payload matches the BFF schema for each protocol", () => {
  const drafts = [
    { ...valid, headers: "X-Key: a", query: "kind={{kind}}" },
    { ...valid, protocol: "websocket", url: "wss://x.test/a" },
    {
      ...emptyDraft(),
      serverId: "1",
      name: "Siren",
      protocol: "modbus_tcp",
      host: "10.0.0.2",
      function: "write_single_register",
      value: "5",
      releaseValue: "1",
    },
  ];
  for (const draft of drafts) {
    const result = createActionInputSchema.safeParse(toCreatePayload(draft));
    assert.ok(result.success, JSON.stringify(result.error?.issues));
  }
});

test("a coil value is a boolean and a register value a number", () => {
  const base = { ...emptyDraft(), protocol: "modbus_tcp", host: "h" };
  assert.equal(toCreatePayload({ ...base, value: "off" }).value, false);
  assert.equal(
    toCreatePayload({
      ...base,
      function: "write_single_register",
      value: "12",
    }).value,
    12,
  );
});

test("an untouched HTTP draft changes nothing", () => {
  const patch = toUpdatePayload(toDraft(http), http);
  assert.equal(hasChanges(patch), false);
});

test("an untouched Modbus draft changes nothing", () => {
  assert.equal(hasChanges(toUpdatePayload(toDraft(modbus), modbus)), false);
});

test("saved headers stay unless replaced or cleared", () => {
  const draft = toDraft(http);
  assert.equal(toUpdatePayload(draft, http).headers, undefined);
  assert.deepEqual(
    toUpdatePayload({ ...draft, headers: "A: b" }, http).headers,
    { A: "b" },
  );
  assert.equal(
    toUpdatePayload({ ...draft, clearHeaders: true }, http).headers,
    null,
  );
});

test("a blank body template clears a saved one", () => {
  const saved = {
    ...http,
    settings: { ...http.settings, bodyTemplate: "{}" },
  };
  const draft = { ...toDraft(saved), bodyTemplate: "" };
  assert.equal(toUpdatePayload(draft, saved).bodyTemplate, null);
});

test("an update only sends what changed and the BFF accepts it", () => {
  const patch = toUpdatePayload({ ...toDraft(http), name: "Renamed" }, http);
  assert.deepEqual(
    Object.entries(patch).filter(([, value]) => value !== undefined),
    [["name", "Renamed"]],
  );
  assert.ok(updateActionInputSchema.safeParse(patch).success);
});
