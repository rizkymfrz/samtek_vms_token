import { z } from "zod";
import { requiredText } from "@/lib/forms/required-text";
import type {
  createActionInputSchema,
  updateActionInputSchema,
} from "../schemas/action";
import type { ActionProtocol, ActionRecord } from "../types";

export type CreatePayload = z.input<typeof createActionInputSchema>;
export type UpdatePayload = z.input<typeof updateActionInputSchema>;

export type Draft = {
  serverId: string | null;
  name: string;
  protocol: ActionProtocol;
  isEnabled: boolean;
  timeoutSeconds: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  url: string;
  query: string;
  headers: string;
  clearHeaders: boolean;
  bodyFormat: "json" | "text";
  bodyTemplate: string;
  includeImage: boolean;
  tlsVerify: boolean;
  maxBodyBytes: string;
  host: string;
  port: string;
  unitId: string;
  function: "write_single_coil" | "write_single_register";
  address: string;
  value: string;
  pulseMs: string;
  releaseValue: string;
};

export const emptyDraft = (): Draft => ({
  serverId: null,
  name: "",
  protocol: "http",
  isEnabled: true,
  timeoutSeconds: "5",
  method: "POST",
  url: "",
  query: "",
  headers: "",
  clearHeaders: false,
  bodyFormat: "json",
  bodyTemplate: "",
  includeImage: false,
  tlsVerify: true,
  maxBodyBytes: "4194304",
  host: "",
  port: "502",
  unitId: "1",
  function: "write_single_coil",
  address: "0",
  value: "on",
  pulseMs: "0",
  releaseValue: "0",
});

const recordToLines = (record: Record<string, string>, separator: string) =>
  Object.entries(record)
    .map(([key, value]) => `${key}${separator}${value}`)
    .join("\n");

export const toDraft = (action: ActionRecord): Draft => {
  const base = {
    ...emptyDraft(),
    serverId: action.edgeServerId,
    name: action.name,
    protocol: action.protocol,
    isEnabled: action.isEnabled,
    timeoutSeconds: String(action.settings.timeoutSeconds),
  };
  if (action.protocol === "modbus_tcp") {
    const { settings } = action;
    return {
      ...base,
      host: settings.host,
      port: String(settings.port),
      unitId: String(settings.unitId),
      function: settings.function,
      address: String(settings.address),
      value:
        settings.function === "write_single_coil"
          ? settings.value
            ? "on"
            : "off"
          : String(settings.value),
      pulseMs: String(settings.pulseMs),
      releaseValue: String(settings.releaseValue ?? 0),
    };
  }
  const { settings } = action;
  return {
    ...base,
    method: action.protocol === "http" ? action.settings.method : "POST",
    url: settings.url,
    query:
      action.protocol === "http"
        ? recordToLines(action.settings.query ?? {}, "=")
        : "",
    bodyFormat: settings.bodyFormat,
    bodyTemplate: settings.bodyTemplate ?? "",
    includeImage: settings.includeImage,
    tlsVerify: settings.tlsVerify,
    maxBodyBytes: String(settings.maxBodyBytes),
  };
};

const linesToRecord = (text: string, separator: string) => {
  const entries: [string, string][] = [];
  for (const line of text.split("\n")) {
    if (line.trim() === "") continue;
    const at = line.indexOf(separator);
    if (at <= 0) return null;
    const key = line.slice(0, at).trim();
    if (key === "") return null;
    entries.push([key, line.slice(at + separator.length).trim()]);
  }
  return Object.fromEntries(entries);
};

const IS_NUMBER = /^\d+(?:\.\d+)?$/;

const whole = (label: string, min: number, max: number) =>
  z
    .string()
    .refine(
      (value) => /^\d+$/.test(value.trim()),
      `${label} must be a whole number.`,
    )
    .refine(
      (value) => Number(value) >= min && Number(value) <= max,
      `${label} must be between ${min} and ${max}.`,
    );

const schemeIssue = (url: string, protocol: ActionProtocol) => {
  const pattern = protocol === "http" ? /^https?:\/\//i : /^wss?:\/\//i;
  if (!pattern.test(url.trim())) {
    return protocol === "http"
      ? "URL must start with http:// or https://."
      : "URL must start with ws:// or wss://.";
  }
  if (/^[a-z]+:\/\/[^/?#]*@/i.test(url.trim())) {
    return "Remove the user name and password from the URL. Use a header.";
  }
  return null;
};

const baseSchema = (editing: boolean) =>
  z.object({
    serverId: z
      .string()
      .nullable()
      .refine((value) => editing || value !== null, "Edge server is required."),
    name: requiredText("Action name", 100),
    protocol: z.enum(["http", "websocket", "modbus_tcp"]),
    isEnabled: z.boolean(),
    timeoutSeconds: z
      .string()
      .refine(
        (value) => IS_NUMBER.test(value.trim()),
        "Timeout must be a number.",
      )
      .refine(
        (value) => Number(value) >= 0.1 && Number(value) <= 60,
        "Timeout must be between 0.1 and 60 seconds.",
      ),
    method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
    url: z.string(),
    query: z.string(),
    headers: z.string(),
    clearHeaders: z.boolean(),
    bodyFormat: z.enum(["json", "text"]),
    bodyTemplate: z
      .string()
      .refine(
        (value) => value.length <= 65536,
        "Body template can be at most 65536 characters.",
      ),
    includeImage: z.boolean(),
    tlsVerify: z.boolean(),
    maxBodyBytes: z.string(),
    host: z.string(),
    port: z.string(),
    unitId: z.string(),
    function: z.enum(["write_single_coil", "write_single_register"]),
    address: z.string(),
    value: z.string(),
    pulseMs: z.string(),
    releaseValue: z.string(),
  });

export const actionDraftSchema = (editing: boolean) =>
  baseSchema(editing).superRefine((draft, context) => {
    const issue = (path: keyof Draft, message: string) =>
      context.addIssue({ code: "custom", path: [path], message });
    const check = (path: keyof Draft, schema: z.ZodType) => {
      const result = schema.safeParse(draft[path]);
      if (!result.success) issue(path, result.error.issues[0].message);
    };
    if (draft.protocol === "modbus_tcp") {
      if (draft.host.trim() === "") issue("host", "Host is required.");
      else if (!/^[^\s/@?#]+$/.test(draft.host.trim())) {
        issue("host", "Enter a host name or an address, without a path.");
      }
      check("port", whole("Port", 1, 65535));
      check("unitId", whole("Unit ID", 0, 255));
      check("address", whole("Address", 0, 65535));
      check("pulseMs", whole("Pulse", 0, 60000));
      if (draft.function === "write_single_register") {
        check("value", whole("Value", 0, 65535));
        check("releaseValue", whole("Release value", 0, 65535));
      }
      return;
    }
    const problem = schemeIssue(draft.url, draft.protocol);
    if (problem) issue("url", problem);
    else if (draft.url.trim().length > 2048) {
      issue("url", "URL can be at most 2048 characters.");
    }
    if (draft.protocol === "websocket" && draft.url.includes("{{")) {
      issue("url", "A WebSocket URL cannot contain placeholders.");
    }
    if (linesToRecord(draft.headers, ":") === null) {
      issue("headers", "Write one header per line as Name: value.");
    }
    if (draft.protocol === "http" && linesToRecord(draft.query, "=") === null) {
      issue("query", "Write one parameter per line as name=value.");
    }
    check("maxBodyBytes", whole("Maximum body size", 1024, 16777216));
  });

const optionalText = (value: string) => value.trim() || undefined;

const bodyPayload = (draft: Draft) => ({
  bodyFormat: draft.bodyFormat,
  bodyTemplate: draft.bodyTemplate.trim() ? draft.bodyTemplate : undefined,
  includeImage: draft.includeImage,
  tlsVerify: draft.tlsVerify,
  maxBodyBytes: Number(draft.maxBodyBytes),
  timeoutSeconds: Number(draft.timeoutSeconds),
});

const modbusValue = (draft: Draft) =>
  draft.function === "write_single_coil"
    ? draft.value === "on"
    : Number(draft.value);

export const toCreatePayload = (draft: Draft): CreatePayload => {
  const common = { name: draft.name.trim(), isEnabled: draft.isEnabled };
  const headers = linesToRecord(draft.headers, ":") ?? {};
  const hasHeaders = Object.keys(headers).length > 0;
  if (draft.protocol === "modbus_tcp") {
    return {
      ...common,
      protocol: "modbus_tcp",
      host: draft.host.trim(),
      port: Number(draft.port),
      unitId: Number(draft.unitId),
      function: draft.function,
      address: Number(draft.address),
      value: modbusValue(draft),
      pulseMs: Number(draft.pulseMs),
      releaseValue:
        draft.function === "write_single_register"
          ? Number(draft.releaseValue)
          : undefined,
      timeoutSeconds: Number(draft.timeoutSeconds),
    };
  }
  if (draft.protocol === "websocket") {
    return {
      ...common,
      ...bodyPayload(draft),
      protocol: "websocket",
      url: draft.url.trim(),
      headers: hasHeaders ? headers : undefined,
    };
  }
  const query = linesToRecord(draft.query, "=") ?? {};
  return {
    ...common,
    ...bodyPayload(draft),
    protocol: "http",
    method: draft.method,
    url: draft.url.trim(),
    query: Object.keys(query).length > 0 ? query : undefined,
    headers: hasHeaders ? headers : undefined,
  };
};

const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

const changed = <T>(next: T, current: T) =>
  same(next, current) ? undefined : next;

const headersPatch = (draft: Draft) => {
  if (draft.clearHeaders) return null;
  const headers = linesToRecord(draft.headers, ":") ?? {};
  return Object.keys(headers).length > 0 ? headers : undefined;
};

export const toUpdatePayload = (
  draft: Draft,
  original: ActionRecord,
): UpdatePayload => {
  const common = {
    name: changed(draft.name.trim(), original.name),
    isEnabled: changed(draft.isEnabled, original.isEnabled),
    timeoutSeconds: changed(
      Number(draft.timeoutSeconds),
      original.settings.timeoutSeconds,
    ),
  };
  if (original.protocol === "modbus_tcp") {
    const { settings } = original;
    const isRegister = draft.function === "write_single_register";
    return {
      ...common,
      host: changed(draft.host.trim(), settings.host),
      port: changed(Number(draft.port), settings.port),
      unitId: changed(Number(draft.unitId), settings.unitId),
      function: changed(draft.function, settings.function),
      address: changed(Number(draft.address), settings.address),
      value: changed(modbusValue(draft), settings.value),
      pulseMs: changed(Number(draft.pulseMs), settings.pulseMs),
      releaseValue: isRegister
        ? changed(Number(draft.releaseValue), settings.releaseValue ?? 0)
        : undefined,
    };
  }
  const { settings } = original;
  const template = optionalText(draft.bodyTemplate) ?? null;
  const query =
    original.protocol === "http"
      ? changed(
          linesToRecord(draft.query, "=") ?? {},
          original.settings.query ?? {},
        )
      : undefined;
  return {
    ...common,
    method:
      original.protocol === "http"
        ? changed(draft.method, original.settings.method)
        : undefined,
    url: changed(draft.url.trim(), settings.url),
    query,
    headers: headersPatch(draft),
    bodyFormat: changed(draft.bodyFormat, settings.bodyFormat),
    bodyTemplate: changed(template, settings.bodyTemplate ?? null),
    includeImage: changed(draft.includeImage, settings.includeImage),
    tlsVerify: changed(draft.tlsVerify, settings.tlsVerify),
    maxBodyBytes: changed(Number(draft.maxBodyBytes), settings.maxBodyBytes),
  };
};

export const hasChanges = (payload: Record<string, unknown>) =>
  Object.values(payload).some((value) => value !== undefined);
