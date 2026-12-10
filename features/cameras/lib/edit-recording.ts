import { z } from "zod";
import {
  MAX_RECORDING_CHANNEL,
  type RecordingRemote,
  type RecordingRemoteInput,
} from "@/lib/api/recording-remote";

export const LOCAL_TARGET = "local";

export type RecordingDraft = {
  destination: string;
  channel: string;
};

export const OFF_RECORDING: RecordingDraft = {
  destination: LOCAL_TARGET,
  channel: "",
};

export const toRecordingDraft = (
  remote: RecordingRemote | null | undefined,
): RecordingDraft =>
  remote
    ? {
        destination: remote.nvrId,
        channel: remote.channel === null ? "" : String(remote.channel),
      }
    : OFF_RECORDING;

const isChannel = (value: string) =>
  value.trim() === "" ||
  (/^\d+$/.test(value.trim()) &&
    Number(value) >= 1 &&
    Number(value) <= MAX_RECORDING_CHANNEL);

export const recordingDraftSchema = z
  .object({ destination: z.string(), channel: z.string() })
  .refine(
    (draft) => draft.destination === LOCAL_TARGET || isChannel(draft.channel),
    {
      path: ["channel"],
      message: `Channel must be between 1 and ${MAX_RECORDING_CHANNEL}.`,
    },
  );

export type RecordingPayload = {
  isRecordingEnabled: boolean;
  recordingRemote: RecordingRemoteInput | null;
};

export const toRecordingPayload = (
  isOn: boolean,
  draft: RecordingDraft,
): RecordingPayload => {
  if (!isOn) return { isRecordingEnabled: false, recordingRemote: null };
  if (draft.destination === LOCAL_TARGET) {
    return { isRecordingEnabled: true, recordingRemote: null };
  }
  const channel = draft.channel.trim();
  return {
    isRecordingEnabled: false,
    recordingRemote: {
      nvrId: draft.destination,
      channel: channel === "" ? undefined : Number(channel),
    },
  };
};
