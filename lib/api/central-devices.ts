import { z } from "zod";
import { actionRuleSchema } from "./action-rule";
import { analyticParamsSchema } from "./analytic-params";
import { cameraEventsSchema } from "./camera-events";
import { createCentralClient, failureMessage } from "./central-client";
import { fetchAllPages } from "./central-pages";
import type { CentralServer } from "./edge-registry";
import { perimetersSchema } from "./perimeters";
import { recordingRemoteSchema } from "./recording-remote";
import { searchIndexSchema } from "./search-index";
import { speakerRuleSchema } from "./speaker-rule";

const applyErrorSchema = z.object({
  code: z.string(),
  field: z.string().nullable(),
  message: z.string(),
});

export const deviceSchema = z.object({
  id: z.coerce.string(),
  edgeServerId: z.coerce.string(),
  name: z.string(),
  isEnabled: z.boolean(),
  sourceMain: z.string(),
  sourceSub: z.string().nullable(),
  sourceThird: z.string().nullable().default(null),
  analyticId: z.string().nullable(),
  analyticParams: analyticParamsSchema.nullable().default(null),
  perimeters: perimetersSchema.nullable().default(null),
  isRecordingEnabled: z.boolean(),
  recordingRemote: recordingRemoteSchema.nullable().optional(),
  searchIndex: searchIndexSchema.nullable().optional(),
  speakerRule: speakerRuleSchema.nullable().optional(),
  actionRule: actionRuleSchema.nullable().optional(),
  cameraEvents: cameraEventsSchema.nullable().optional(),
  applyStatus: z.enum(["applied", "rejected"]).nullable().catch(null),
  applyError: applyErrorSchema.nullable().catch(null),
});

type CentralDevice = z.output<typeof deviceSchema>;

type DeviceFailure = {
  serverId: string;
  serverName: string;
  message: string;
};

export const listCentralDevices = async (
  token: string,
  servers: CentralServer[],
) => {
  const client = createCentralClient(token);
  const settled = await Promise.allSettled(
    servers.map((server) =>
      fetchAllPages(
        client,
        `/v1/edge-servers/${server.id}/devices`,
        deviceSchema,
      ),
    ),
  );
  const devices: CentralDevice[] = [];
  const failures: DeviceFailure[] = [];
  settled.forEach((outcome, index) => {
    if (outcome.status === "fulfilled") {
      devices.push(...outcome.value);
      return;
    }
    const { id, name } = servers[index];
    console.error(`[devices server ${id}]`, outcome.reason);
    failures.push({
      serverId: id,
      serverName: name,
      message: failureMessage(outcome.reason),
    });
  });
  return { devices, failures };
};
