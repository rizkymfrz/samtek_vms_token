import type { ParamValue } from "@/lib/api/analytic-params";
import type { AnnouncedAnalytic } from "../schemas/edge-message";
import type {
  AlarmEventSpec,
  AnalyticDescriptor,
  DetailField,
  DetailFieldType,
  ParamKind,
  ParamSpec,
} from "../types";

type Announced = NonNullable<
  NonNullable<AnnouncedAnalytic["params_schema"]>["properties"]
>[string];

const kindOf = (spec: Announced): ParamKind => {
  switch (spec.type) {
    case "boolean":
      return "boolean";
    case "integer":
      return spec["x-widget"] === "slider" &&
        spec.minimum !== undefined &&
        spec.maximum !== undefined
        ? "range"
        : "integer";
    case "number":
      return "number";
    case "array":
      return "list";
    default:
      if (spec.enum?.length) return "choice";
      if (spec.format === "time") return "time";
      if (spec.format === "date") return "date";
      if (spec.format === "date-time") return "datetime";
      return "text";
  }
};

const fallbackOf = (value: unknown): ParamValue | null => {
  if (
    typeof value === "boolean" ||
    typeof value === "number" ||
    typeof value === "string"
  ) {
    return value;
  }
  if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
    return value;
  }
  return null;
};

const toSpec = (key: string, spec: Announced): ParamSpec => ({
  key,
  title: spec.title || null,
  description: spec.description || null,
  kind: kindOf(spec),
  options: spec.enum ?? spec.items?.enum ?? [],
  min: spec.minimum ?? null,
  max: spec.maximum ?? null,
  fallback: fallbackOf(spec.default),
});

const DETAIL_TYPES: ReadonlySet<string> = new Set([
  "string",
  "integer",
  "number",
  "boolean",
]);

const DETAIL_NAME = /^[a-z][a-z0-9_]*$/i;

const toEvents = (
  schemas: NonNullable<AnnouncedAnalytic["event_schemas"]>,
): AlarmEventSpec[] =>
  Object.entries(schemas).map(([kind, schema]) => ({
    kind,
    fields: Object.entries(schema.properties ?? {}).flatMap(
      ([name, spec]): DetailField[] =>
        DETAIL_NAME.test(name) && spec.type && DETAIL_TYPES.has(spec.type)
          ? [{ name, type: spec.type as DetailFieldType }]
          : [],
    ),
  }));

export const toDescriptors = (
  analytics: AnnouncedAnalytic[],
): AnalyticDescriptor[] =>
  analytics.map((analytic) => ({
    id: analytic.id,
    name: analytic.name,
    supportsSearchIndex: analytic.supports_search_index === true,
    params: Object.entries(analytic.params_schema?.properties ?? {}).map(
      ([key, spec]) => toSpec(key, spec),
    ),
    events: toEvents(analytic.event_schemas ?? {}),
  }));

export const mergeEvents = (
  catalogs: Iterable<AnalyticDescriptor[]>,
): ReadonlyMap<string, AlarmEventSpec[]> => {
  const merged = new Map<string, Map<string, Map<string, DetailField>>>();
  for (const descriptors of catalogs) {
    for (const { id, events } of descriptors) {
      const kinds = merged.get(id) ?? new Map();
      merged.set(id, kinds);
      for (const { kind, fields } of events) {
        const known = kinds.get(kind) ?? new Map();
        kinds.set(kind, known);
        for (const field of fields) {
          if (!known.has(field.name)) known.set(field.name, field);
        }
      }
    }
  }
  return new Map(
    [...merged].map(([id, kinds]) => [
      id,
      [...kinds].map(([kind, fields]) => ({
        kind,
        fields: [...fields.values()],
      })),
    ]),
  );
};
