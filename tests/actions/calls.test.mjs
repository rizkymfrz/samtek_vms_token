import assert from "node:assert/strict";
import { test } from "node:test";
import { applyState } from "../../features/actions/lib/apply-state.ts";
import {
  durationText,
  reasonText,
  statusOf,
} from "../../features/actions/lib/calls.ts";
import {
  DEFAULT_FILTERS,
  filterActions,
} from "../../features/actions/lib/filter-actions.ts";

test("a delivery status has a label and an unknown one is sentence case", () => {
  assert.equal(statusOf("success").label, "Sent");
  assert.equal(statusOf("skipped_schedule").label, "Outside schedule");
  assert.equal(statusOf("queue_full").label, "Queue full");
});

test("a reason keeps HTTP uppercase and drops underscores", () => {
  assert.equal(reasonText("http 503"), "HTTP 503");
  assert.equal(reasonText("not_connected"), "Not connected");
  assert.equal(reasonText(null), "—");
});

test("a short duration is in milliseconds and a long one in seconds", () => {
  assert.equal(durationText(412), "412ms");
  assert.equal(durationText(1500), "1.5s");
});

test("an action without a reported result is pending", () => {
  assert.equal(applyState({ applyStatus: null }), "pending");
});

const base = { id: "1", edgeServerId: "1", isEnabled: true, headerNames: [] };

const actions = [
  {
    ...base,
    name: "Ops webhook",
    protocol: "http",
    settings: { url: "https://ops.example.com/hook" },
  },
  {
    ...base,
    id: "2",
    name: "Siren",
    isEnabled: false,
    protocol: "modbus_tcp",
    settings: { host: "10.0.0.2", port: 502 },
  },
];

test("the filters match the name, the target, the protocol and the status", () => {
  const ids = (patch) =>
    filterActions(actions, { ...DEFAULT_FILTERS, ...patch }).map((a) => a.id);
  assert.deepEqual(ids({}), ["1", "2"]);
  assert.deepEqual(ids({ query: "10.0.0.2" }), ["2"]);
  assert.deepEqual(ids({ query: "ops.example" }), ["1"]);
  assert.deepEqual(ids({ protocol: "modbus_tcp" }), ["2"]);
  assert.deepEqual(ids({ status: "disabled" }), ["2"]);
});
