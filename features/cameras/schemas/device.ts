import { z } from "zod";
import { actionRuleInputSchema } from "@/lib/api/action-rule";
import { analyticParamsSchema } from "@/lib/api/analytic-params";
import { cameraEventsInputSchema } from "@/lib/api/camera-events";
import { deviceSchema } from "@/lib/api/central-devices";
import { perimetersSchema } from "@/lib/api/perimeters";
import { recordingRemoteInputSchema } from "@/lib/api/recording-remote";
import { searchIndexSchema } from "@/lib/api/search-index";
import { speakerRuleInputSchema } from "@/lib/api/speaker-rule";

export const deviceResponseSchema = z.object({ data: deviceSchema });

export const createDeviceInputSchema = z.object({
  name: z.string(),
  isEnabled: z.boolean().optional(),
  sourceMain: z.string(),
  sourceSub: z.string().optional(),
  sourceThird: z.string().optional(),
  analyticId: z.string().optional(),
  isRecordingEnabled: z.boolean().optional(),
  recordingRemote: recordingRemoteInputSchema.optional(),
});

export const updateDeviceInputSchema = z.strictObject({
  name: z.string().optional(),
  isEnabled: z.boolean().optional(),
  sourceMain: z.string().optional(),
  sourceSub: z.string().nullable().optional(),
  sourceThird: z.string().nullable().optional(),
  analyticId: z.string().nullable().optional(),
  analyticParams: analyticParamsSchema.optional(),
  perimeters: perimetersSchema.optional(),
  searchIndex: searchIndexSchema.nullable().optional(),
  speakerRule: speakerRuleInputSchema.nullable().optional(),
  actionRule: actionRuleInputSchema.nullable().optional(),
  cameraEvents: cameraEventsInputSchema.nullable().optional(),
  isRecordingEnabled: z.boolean().optional(),
  recordingRemote: recordingRemoteInputSchema.nullable().optional(),
});
