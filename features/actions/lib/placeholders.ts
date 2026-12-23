import type { AlarmEventSpec } from "@/features/edge-status";

export type PlaceholderItem = {
  name: string;
  label: string;
  snippet: string;
  hint?: string;
  cursorBack?: number;
};

const value = (name: string, label: string): PlaceholderItem => ({
  name,
  label,
  snippet: `{{${name}}}`,
});

export const ALARM_PLACEHOLDERS: PlaceholderItem[] = [
  value("title", "Title"),
  value("description", "Description"),
  value("object", "Object"),
  value("risk", "Risk"),
  value("riskLevel", "Risk level"),
  value("camera", "Camera"),
  value("area", "Perimeter"),
  value("time", "Time"),
  value("analytic", "Analytic"),
  value("analyticId", "Analytic ID"),
  value("kind", "Alarm type"),
];

export const EVENT_PLACEHOLDERS: PlaceholderItem[] = [
  value("deviceId", "Camera ID"),
  value("eventId", "Event ID"),
  value("occurredAt", "Occurred at"),
  value("trackId", "Track ID"),
  value("confidence", "Confidence"),
];

export const IMAGE_PLACEHOLDERS: PlaceholderItem[] = [
  value("image", "Snapshot"),
  value("plateImage", "Plate image"),
  value("vehicleImage", "Vehicle image"),
];

const CLOSE = "{{/if}}";

const block = (flag: string, label: string): PlaceholderItem => ({
  name: flag,
  label,
  snippet: `{{#if ${flag}}}${CLOSE}`,
  hint: `{{#if ${flag}}}`,
  cursorBack: CLOSE.length,
});

export const BLOCK_PLACEHOLDERS: PlaceholderItem[] = [
  block("isHighRisk", "High risk"),
  block("isMediumRisk", "Medium risk"),
  block("isLowRisk", "Low risk"),
  block("hasImage", "Has snapshot"),
  block("hasPlateImage", "Has plate image"),
  block("hasVehicleImage", "Has vehicle image"),
];

const BUILT_IN_DETAIL = ["stay_seconds", "direction"];

export const detailNames = (
  alarmEvents: ReadonlyMap<string, AlarmEventSpec[]>,
) => [
  ...new Set([
    ...BUILT_IN_DETAIL,
    ...[...alarmEvents.values()].flatMap((events) =>
      events.flatMap((event) => event.fields.map((field) => field.name)),
    ),
  ]),
];

export const detailPlaceholder = (name: string) =>
  value(`detail.${name}`, name);

export const insertAt = (
  text: string,
  snippet: string,
  start: number,
  end: number,
  cursorBack = 0,
) => ({
  text: text.slice(0, start) + snippet + text.slice(end),
  cursor: start + snippet.length - cursorBack,
});
