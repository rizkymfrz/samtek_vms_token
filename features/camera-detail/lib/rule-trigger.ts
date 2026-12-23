import { z } from "zod";
import {
  CLOCK,
  MAX_COOLDOWN_SECONDS,
  SPEAKER_DAYS,
} from "@/lib/api/speaker-rule";

export const DEFAULT_TIMEZONE = "Asia/Jakarta";

export type TriggerDraft = {
  kinds: string[];
  labels: string[];
  cooldownSeconds: number;
  hasSchedule: boolean;
  timezone: string;
  days: string[];
  start: string;
  end: string;
};

export const OFF_TRIGGER: TriggerDraft = {
  kinds: [],
  labels: [],
  cooldownSeconds: 0,
  hasSchedule: false,
  timezone: DEFAULT_TIMEZONE,
  days: [...SPEAKER_DAYS],
  start: "18:00",
  end: "06:00",
};

type RuleTrigger = {
  trigger: {
    kinds: string[] | null;
    labels: string[] | null;
    cooldownSeconds: number;
  };
  schedule: {
    timezone: string;
    days: string[];
    start: string;
    end: string;
  } | null;
};

export const toTriggerDraft = (rule: RuleTrigger): TriggerDraft => ({
  kinds: rule.trigger.kinds ?? [],
  labels: rule.trigger.labels ?? [],
  cooldownSeconds: rule.trigger.cooldownSeconds,
  hasSchedule: rule.schedule !== null,
  timezone: rule.schedule?.timezone ?? DEFAULT_TIMEZONE,
  days: rule.schedule?.days ?? [...SPEAKER_DAYS],
  start: rule.schedule?.start ?? OFF_TRIGGER.start,
  end: rule.schedule?.end ?? OFF_TRIGGER.end,
});

export const toTriggerPayload = (draft: TriggerDraft) => ({
  trigger: {
    kinds: draft.kinds.length > 0 ? draft.kinds : undefined,
    labels: draft.labels.length > 0 ? draft.labels : undefined,
    cooldownSeconds: draft.cooldownSeconds,
  },
  schedule: draft.hasSchedule
    ? {
        timezone: draft.timezone.trim(),
        days: SPEAKER_DAYS.filter((day) => draft.days.includes(day)),
        start: draft.start,
        end: draft.end,
      }
    : null,
});

export const checkTrigger = (
  draft: TriggerDraft,
  fail: (path: string, message: string) => void,
) => {
  const cooldown = z
    .number("Enter a number from 0 to 86400.")
    .min(0, "Cooldown must be from 0 to 86400 seconds.")
    .max(MAX_COOLDOWN_SECONDS, "Cooldown must be from 0 to 86400 seconds.")
    .safeParse(draft.cooldownSeconds);
  if (!cooldown.success) {
    fail("cooldownSeconds", cooldown.error.issues[0].message);
  }
  if (draft.kinds.length === 0 && draft.labels.length === 0) {
    fail("kinds", "Choose at least one alarm type or label.");
  }
  if (!draft.hasSchedule) return;
  if (!draft.timezone.trim()) fail("timezone", "Time zone is required.");
  if (draft.days.length === 0) fail("days", "Choose at least one day.");
  if (!CLOCK.test(draft.start)) fail("start", "Use the HH:mm format.");
  if (!CLOCK.test(draft.end)) fail("end", "Use the HH:mm format.");
};
