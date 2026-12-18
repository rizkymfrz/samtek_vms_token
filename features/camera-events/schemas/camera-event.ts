import { z } from "zod";

const fields = z.record(z.string(), z.string()).catch({});

const edgeCameraEventSchema = z.object({
  event_id: z.string(),
  device_id: z.string().nullish(),
  occurred_at: z.string(),
  kind: z.string(),
  topic: z.string(),
  operation: z.string(),
  source: fields,
  data: fields,
});

export const edgeCameraEventsResponseSchema = z.object({
  events: z.array(edgeCameraEventSchema),
});

export type EdgeCameraEventPayload = z.output<typeof edgeCameraEventSchema>;
