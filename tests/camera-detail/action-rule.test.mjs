import assert from "node:assert/strict";
import { test } from "node:test";
import {
  actionRuleDraftSchema,
  OFF_ACTION_RULE,
  toActionRuleDraft,
  toActionRulePayload,
} from "../../features/camera-detail/lib/edit-action-rule.ts";
import { actionRuleInputSchema } from "../../lib/api/action-rule.ts";

const on = {
  ...OFF_ACTION_RULE,
  isOn: true,
  actionIds: ["7"],
  kinds: ["area_dwell"],
};

const issues = (draft) => {
  const result = actionRuleDraftSchema.safeParse(draft);
  return result.success
    ? []
    : result.error.issues.map((i) => `${i.path[0]}: ${i.message}`);
};

test("a rule that is off is never validated", () => {
  assert.deepEqual(issues(OFF_ACTION_RULE), []);
});

test("a rule needs an action and a trigger", () => {
  assert.deepEqual(issues(on), []);
  assert.deepEqual(issues({ ...on, actionIds: [] }), [
    "actionIds: Choose at least one action.",
  ]);
  assert.deepEqual(
    issues({ ...on, actionIds: Array.from({ length: 11 }, (_, i) => `${i}`) }),
    ["actionIds: Choose at most 10 actions."],
  );
  assert.deepEqual(issues({ ...on, kinds: [], labels: [] }), [
    "kinds: Choose at least one alarm type or label.",
  ]);
  assert.deepEqual(issues({ ...on, kinds: [], labels: ["person"] }), []);
});

test("the cooldown and the schedule are checked like the speaker rule", () => {
  assert.deepEqual(issues({ ...on, cooldownSeconds: 90_000 }), [
    "cooldownSeconds: Cooldown must be from 0 to 86400 seconds.",
  ]);
  assert.deepEqual(
    issues({ ...on, hasSchedule: true, days: [], start: "25:00" }),
    ["days: Choose at least one day.", "start: Use the HH:mm format."],
  );
});

test("a saved rule fills the draft and the draft builds the payload back", () => {
  const rule = {
    isEnabled: true,
    actionIds: ["7", "8"],
    trigger: { kinds: ["area_dwell"], labels: null, cooldownSeconds: 30 },
    schedule: {
      timezone: "Asia/Jakarta",
      days: ["mon", "fri"],
      start: "08:00",
      end: "17:00",
    },
  };
  const draft = toActionRuleDraft(rule);
  assert.equal(draft.isOn, true);
  assert.deepEqual(draft.labels, []);
  assert.deepEqual(toActionRulePayload(draft), {
    isEnabled: true,
    actionIds: ["7", "8"],
    trigger: { kinds: ["area_dwell"], labels: undefined, cooldownSeconds: 30 },
    schedule: rule.schedule,
  });
});

test("no saved rule gives an off draft and the payload passes the BFF schema", () => {
  assert.deepEqual(toActionRuleDraft(null), OFF_ACTION_RULE);
  assert.deepEqual(toActionRuleDraft(undefined), OFF_ACTION_RULE);
  const result = actionRuleInputSchema.safeParse(toActionRulePayload(on));
  assert.ok(result.success, JSON.stringify(result.error?.issues));
});
