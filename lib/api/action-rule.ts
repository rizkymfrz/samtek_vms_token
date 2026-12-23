import { z } from "zod";
import {
  MAX_COOLDOWN_SECONDS,
  MAX_TRIGGER_ITEMS,
  ruleScheduleSchema,
  triggerList,
} from "./speaker-rule";

export const MAX_RULE_ACTIONS = 10;

export const actionRuleSchema = z.object({
  isEnabled: z.boolean(),
  actionIds: z.array(z.coerce.string()),
  trigger: z.object({
    kinds: z.array(z.string()).nullable().default(null),
    labels: z.array(z.string()).nullable().default(null),
    cooldownSeconds: z.number(),
  }),
  schedule: ruleScheduleSchema.nullable().default(null),
});

export type ActionRule = z.output<typeof actionRuleSchema>;

export const actionRuleInputSchema = z.strictObject({
  isEnabled: z.boolean(),
  actionIds: z
    .array(z.string().regex(/^[0-9]+$/))
    .min(1)
    .max(MAX_RULE_ACTIONS),
  trigger: z.strictObject({
    kinds: triggerList.max(MAX_TRIGGER_ITEMS).optional(),
    labels: triggerList.max(MAX_TRIGGER_ITEMS).optional(),
    cooldownSeconds: z.number().min(0).max(MAX_COOLDOWN_SECONDS),
  }),
  schedule: ruleScheduleSchema.nullable(),
});

export type ActionRuleInput = z.output<typeof actionRuleInputSchema>;
