import { z } from "zod";

const bodyFormat = z.enum(["json", "text"]);

const httpSettings = z.object({
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
  url: z.string(),
  query: z.record(z.string(), z.string()).optional(),
  bodyFormat,
  bodyTemplate: z.string().nullable().optional(),
  includeImage: z.boolean(),
  tlsVerify: z.boolean(),
  maxBodyBytes: z.number().int(),
  timeoutSeconds: z.number(),
});

const websocketSettings = z.object({
  url: z.string(),
  bodyFormat,
  bodyTemplate: z.string().nullable().optional(),
  includeImage: z.boolean(),
  tlsVerify: z.boolean(),
  maxBodyBytes: z.number().int(),
  timeoutSeconds: z.number(),
});

const modbusSettings = z.object({
  host: z.string(),
  port: z.number().int(),
  unitId: z.number().int(),
  function: z.enum(["write_single_coil", "write_single_register"]),
  address: z.number().int(),
  value: z.union([z.boolean(), z.number()]),
  pulseMs: z.number().int(),
  releaseValue: z.number().int().nullable().optional(),
  timeoutSeconds: z.number(),
});

const common = {
  id: z.coerce.string(),
  edgeServerId: z.coerce.string(),
  name: z.string(),
  isEnabled: z.boolean(),
  headerNames: z.array(z.string()),
  applyStatus: z.enum(["applied", "rejected"]).nullable().catch(null),
  applyError: z
    .object({
      code: z.string(),
      field: z.string().nullable(),
      message: z.string(),
    })
    .nullable()
    .catch(null),
  createdAt: z.iso.datetime(),
};

export const actionSchema = z.discriminatedUnion("protocol", [
  z.object({
    ...common,
    protocol: z.literal("http"),
    settings: httpSettings,
  }),
  z.object({
    ...common,
    protocol: z.literal("websocket"),
    settings: websocketSettings,
  }),
  z.object({
    ...common,
    protocol: z.literal("modbus_tcp"),
    settings: modbusSettings,
  }),
]);

const name = z.string().min(1).max(100);
const timeoutSeconds = z.number().min(0.1).max(60);
const headers = z.record(z.string(), z.string());

const bodyFields = {
  bodyFormat: bodyFormat.optional(),
  includeImage: z.boolean().optional(),
  tlsVerify: z.boolean().optional(),
  maxBodyBytes: z.number().int().min(1024).max(16777216).optional(),
  timeoutSeconds: timeoutSeconds.optional(),
};

const modbusFields = {
  host: z.string().min(1).max(255),
  port: z.number().int().min(1).max(65535),
  unitId: z.number().int().min(0).max(255),
  function: z.enum(["write_single_coil", "write_single_register"]),
  address: z.number().int().min(0).max(65535),
  value: z.union([z.boolean(), z.number().int().min(0).max(65535)]),
  pulseMs: z.number().int().min(0).max(60000),
  releaseValue: z.number().int().min(0).max(65535),
  timeoutSeconds,
};

export const createActionInputSchema = z.discriminatedUnion("protocol", [
  z.strictObject({
    protocol: z.literal("http"),
    name,
    isEnabled: z.boolean(),
    method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).optional(),
    url: z.string().min(1).max(2048),
    query: headers.optional(),
    headers: headers.optional(),
    bodyTemplate: z.string().max(65536).optional(),
    ...bodyFields,
  }),
  z.strictObject({
    protocol: z.literal("websocket"),
    name,
    isEnabled: z.boolean(),
    url: z.string().min(1).max(2048),
    headers: headers.optional(),
    bodyTemplate: z.string().max(65536).optional(),
    ...bodyFields,
  }),
  z.strictObject({
    protocol: z.literal("modbus_tcp"),
    name,
    isEnabled: z.boolean(),
    host: modbusFields.host,
    port: modbusFields.port.optional(),
    unitId: modbusFields.unitId.optional(),
    function: modbusFields.function,
    address: modbusFields.address,
    value: modbusFields.value,
    pulseMs: modbusFields.pulseMs.optional(),
    releaseValue: modbusFields.releaseValue.optional(),
    timeoutSeconds: timeoutSeconds.optional(),
  }),
]);

export const updateActionInputSchema = z.strictObject({
  name: name.optional(),
  isEnabled: z.boolean().optional(),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).optional(),
  url: z.string().min(1).max(2048).optional(),
  query: headers.optional(),
  headers: headers.nullable().optional(),
  bodyTemplate: z.string().max(65536).nullable().optional(),
  ...bodyFields,
  host: modbusFields.host.optional(),
  port: modbusFields.port.optional(),
  unitId: modbusFields.unitId.optional(),
  function: modbusFields.function.optional(),
  address: modbusFields.address.optional(),
  value: modbusFields.value.optional(),
  pulseMs: modbusFields.pulseMs.optional(),
  releaseValue: modbusFields.releaseValue.optional(),
});

export const actionResponseSchema = z.object({ data: actionSchema });

export const actionTestResponseSchema = z.object({
  data: z.object({
    calls: z.array(
      z.object({
        actionId: z.string().nullable(),
        status: z.string(),
        reason: z.string().nullable(),
        statusCode: z.number(),
        durationMs: z.number(),
      }),
    ),
  }),
});
