import { z } from "zod";
import {
  type ActionRule,
  type ActionRuleInput,
  MAX_RULE_ACTIONS,
} from "@/lib/api/action-rule";
import {
  checkTrigger,
  OFF_TRIGGER,
  toTriggerDraft,
  toTriggerPayload,
  type TriggerDraft,
} from "./rule-trigger";

export type ActionRuleDraft = TriggerDraft & {
  isOn: boolean;
  actionIds: string[];
};

export const OFF_ACTION_RULE: ActionRuleDraft = {
  ...OFF_TRIGGER,
  isOn: false,
  actionIds: [],
};

export const toActionRuleDraft = (
  rule: ActionRule | null | undefined,
): ActionRuleDraft =>
  rule
    ? {
        ...toTriggerDraft(rule),
        isOn: rule.isEnabled,
        actionIds: rule.actionIds,
      }
    : OFF_ACTION_RULE;

export const actionRuleDraftSchema = z
  .object({
    isOn: z.boolean(),
    actionIds: z.array(z.string()),
    kinds: z.array(z.string()),
    labels: z.array(z.string()),
    cooldownSeconds: z.number(),
    hasSchedule: z.boolean(),
    timezone: z.string(),
    days: z.array(z.string()),
    start: z.string(),
    end: z.string(),
  })
  .superRefine((draft, context) => {
    if (!draft.isOn) return;
    const fail = (path: string, message: string) =>
      context.addIssue({ code: "custom", path: [path], message });
    if (draft.actionIds.length === 0) {
      fail("actionIds", "Choose at least one action.");
    } else if (draft.actionIds.length > MAX_RULE_ACTIONS) {
      fail("actionIds", `Choose at most ${MAX_RULE_ACTIONS} actions.`);
    }
    checkTrigger(draft, fail);
  });

export const toActionRulePayload = (
  draft: ActionRuleDraft,
): ActionRuleInput => ({
  isEnabled: true,
  actionIds: draft.actionIds,
  ...toTriggerPayload(draft),
});
