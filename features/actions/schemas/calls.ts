import { z } from "zod";

const edgeCallSchema = z.object({
  call_id: z.string(),
  occurred_at: z.string(),
  source: z.string(),
  device_id: z.string().nullish(),
  action_id: z.string().nullish(),
  event_id: z.string().nullish(),
  kind: z.string().nullish(),
  label: z.string().nullish(),
  status: z.string(),
  reason: z.string().nullish(),
  status_code: z.number().nullish(),
  duration_ms: z.number(),
});

export const edgeCallsResponseSchema = z.object({
  calls: z.array(edgeCallSchema),
});
