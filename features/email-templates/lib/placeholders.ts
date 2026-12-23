import type { AlarmEventSpec, DetailField } from "@/features/edge-status";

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

const RISK_CLOSE = "{{/if}}";

const riskBlock = (flag: string, label: string): PlaceholderItem => ({
  name: flag,
  label,
  snippet: `{{#if ${flag}}}${RISK_CLOSE}`,
  hint: `{{#if ${flag}}}`,
  cursorBack: RISK_CLOSE.length,
});

export const RISK_PLACEHOLDERS: PlaceholderItem[] = [
  riskBlock("isHighRisk", "High risk"),
  riskBlock("isMediumRisk", "Medium risk"),
  riskBlock("isLowRisk", "Low risk"),
];

export const BLOCK_PLACEHOLDERS: PlaceholderItem[] = [
  {
    name: "logo",
    label: "Logo",
    hint: "cid:logo",
    snippet:
      '<img src="cid:logo" alt="Samtek" height="32" style="display:block;height:32px;width:auto;">',
  },
  {
    name: "hasImage",
    label: "Snapshot",
    hint: "cid:image",
    snippet:
      '{{#if hasImage}}<img src="cid:image" alt="Snapshot" style="max-width:100%">{{/if}}',
  },
  {
    name: "hasPlateImage",
    label: "Plate",
    hint: "cid:plate",
    snippet: '{{#if hasPlateImage}}<img src="cid:plate" alt="Plate">{{/if}}',
  },
];

export const BUILT_IN_EVENTS: AlarmEventSpec[] = [
  { kind: "area_dwell", fields: [{ name: "stay_seconds", type: "integer" }] },
  { kind: "line_cross", fields: [{ name: "direction", type: "string" }] },
];

export const detailFieldsFor = (
  announced: AlarmEventSpec[],
  kind: string | null,
): DetailField[] => {
  const fields = new Map<string, DetailField>();
  for (const event of [...BUILT_IN_EVENTS, ...announced]) {
    if (kind !== null && event.kind !== kind) continue;
    for (const field of event.fields) {
      if (!fields.has(field.name)) fields.set(field.name, field);
    }
  }
  return [...fields.values()];
};

export const announcedKinds = (announced: AlarmEventSpec[]) =>
  announced.map((event) => event.kind);

export const detailPlaceholder = (name: string) =>
  value(`detail.${name}`, name);

const SAMPLE_DETAIL: Record<string, string | number> = {
  stay_seconds: 34,
  plate_number: "B1234CD",
  speed_kmh: 63,
};

const sampleOf = (name: string, field: DetailField | undefined) => {
  const known = SAMPLE_DETAIL[name];
  if (known !== undefined) return known;
  switch (field?.type) {
    case "integer":
      return 1;
    case "number":
      return 1.5;
    case "boolean":
      return true;
    default:
      return "sample";
  }
};

const DETAIL_PATTERN = /\{\{\s*(?:#if\s+)?detail\.([a-z0-9_]+)\s*\}\}/gi;

export const previewDetail = (
  fields: DetailField[],
  ...sources: string[]
): Record<string, string | number | boolean> | undefined => {
  const detail: Record<string, string | number | boolean> = {};
  for (const source of sources) {
    for (const match of source.matchAll(DETAIL_PATTERN)) {
      const name = match[1];
      if (!name) continue;
      detail[name] = sampleOf(
        name,
        fields.find((field) => field.name === name),
      );
    }
  }
  return Object.keys(detail).length > 0 ? detail : undefined;
};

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
