import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emptyDraft,
  isServerFamily,
  routeDraftSchema,
  sameTargets,
  toCreatePayload,
  toDraft,
  toUpdatePayload,
} from "../../features/notification-routes/lib/edit-route.ts";

const route = {
  id: "5",
  name: "Night shift",
  scope: "device",
  groupId: null,
  edgeServerId: "2",
  deviceId: "9",
  analyticId: "ppe_detection",
  kind: null,
  minRiskLevel: "medium",
  cooldownSeconds: 60,
  isActive: true,
  createdAt: "2026-12-04T00:00:00.000Z",
  targets: [
    {
      contactChannelId: "3",
      contactId: "1",
      contactName: "Pos",
      channel: "whatsapp",
      address: "628123456789",
      isActive: true,
    },
  ],
};

const issues = (draft) => {
  const result = routeDraftSchema.safeParse(draft);
  return result.success
    ? []
    : result.error.issues.map((issue) => [issue.path.join("."), issue.message]);
};

test("every scope asks for what it points at", () => {
  const base = { ...emptyDraft(), name: "Route" };
  assert.deepEqual(issues({ ...base, scope: "global" }), []);
  assert.deepEqual(issues({ ...base, scope: "group" }), [
    ["groupId", "Group is required."],
  ]);
  assert.deepEqual(issues({ ...base, scope: "server" }), [
    ["serverId", "Edge server is required."],
  ]);
  assert.deepEqual(issues({ ...base, scope: "device", serverId: "2" }), [
    ["deviceId", "Camera is required."],
  ]);
});

test("the cooldown is a whole number of at most one day", () => {
  const draft = { ...emptyDraft(), name: "Route", serverId: "2" };
  assert.deepEqual(issues({ ...draft, cooldownSeconds: "1.5" }), [
    ["cooldownSeconds", "Cooldown must be a whole number."],
  ]);
  assert.equal(issues({ ...draft, cooldownSeconds: "86401" }).length, 1);
  assert.deepEqual(issues({ ...draft, cooldownSeconds: "86400" }), []);
});

test("a route has at most 50 recipients", () => {
  const draft = {
    ...emptyDraft(),
    name: "Route",
    scope: "global",
    targetIds: Array.from({ length: 51 }, (_, i) => String(i)),
  };
  assert.equal(issues(draft)[0][0], "targetIds");
});

test("only server and camera routes use the edge server family", () => {
  assert.deepEqual(
    ["device", "server", "group", "global"].map(isServerFamily),
    [true, true, false, false],
  );
});

test("the create payload carries only the scope field of its family", () => {
  const draft = {
    ...emptyDraft(),
    name: " Route ",
    scope: "group",
    groupId: "4",
    serverId: "2",
    deviceId: "9",
  };
  assert.deepEqual(toCreatePayload(draft), {
    name: "Route",
    analyticId: undefined,
    kind: undefined,
    minRiskLevel: undefined,
    cooldownSeconds: 0,
    isActive: true,
    groupId: "4",
  });
  const device = toCreatePayload({ ...draft, scope: "device" });
  assert.equal(device.deviceId, "9");
  assert.equal("groupId" in device, false);
});

test("clearing a filter sends null, and unchanged fields are left out", () => {
  const draft = toDraft(route, () => null);
  assert.equal(draft.serverId, "2");
  assert.deepEqual(toUpdatePayload(draft, route), {
    name: undefined,
    analyticId: undefined,
    kind: undefined,
    minRiskLevel: undefined,
    cooldownSeconds: undefined,
    isActive: undefined,
  });
  const patch = toUpdatePayload(
    { ...draft, analyticId: null, minRiskLevel: "high", cooldownSeconds: "0" },
    route,
  );
  assert.equal(patch.analyticId, null);
  assert.equal(patch.minRiskLevel, "high");
  assert.equal(patch.cooldownSeconds, 0);
});

test("recipients are compared as a set", () => {
  const draft = toDraft(route, () => null);
  assert.equal(sameTargets(draft, route), true);
  assert.equal(sameTargets({ ...draft, targetIds: ["3", "4"] }, route), false);
  assert.equal(sameTargets({ ...draft, targetIds: [] }, route), false);
});
