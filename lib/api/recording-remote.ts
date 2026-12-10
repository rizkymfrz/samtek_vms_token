import { z } from "zod";

export const MAX_RECORDING_CHANNEL = 256;

export const recordingRemoteSchema = z.object({
  nvrId: z.coerce.string(),
  channel: z.number().int().nullable().default(null),
});

export type RecordingRemote = z.output<typeof recordingRemoteSchema>;

export const recordingRemoteInputSchema = z.strictObject({
  nvrId: z.string().regex(/^[0-9]+$/),
  channel: z.number().int().min(1).max(MAX_RECORDING_CHANNEL).optional(),
});

export const isRecordingOn = (
  isRecordingEnabled: boolean,
  remote: RecordingRemote | null | undefined,
) => isRecordingEnabled || remote != null;

export type RecordingRemoteInput = z.output<typeof recordingRemoteInputSchema>;
