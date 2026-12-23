import type { ActionRuleInput } from "@/lib/api/action-rule";
import type { AnalyticParams } from "@/lib/api/analytic-params";
import type { CameraEventsInput } from "@/lib/api/camera-events";
import type { Perimeters } from "@/lib/api/perimeters";
import type { RecordingRemoteInput } from "@/lib/api/recording-remote";
import type { SearchIndexConfig } from "@/lib/api/search-index";
import type { SpeakerRuleInput } from "@/lib/api/speaker-rule";
import { http } from "@/lib/axios/browser-client";
import type { CameraRecord } from "../types";

type CreatePayload = {
  name: string;
  isEnabled: boolean;
  sourceMain: string;
  sourceSub?: string;
  sourceThird?: string;
  analyticId?: string;
  isRecordingEnabled: boolean;
  recordingRemote?: RecordingRemoteInput;
};

type UpdatePayload = {
  name?: string;
  isEnabled?: boolean;
  sourceMain?: string;
  sourceSub?: string | null;
  sourceThird?: string | null;
  analyticId?: string | null;
  isRecordingEnabled?: boolean;
  recordingRemote?: RecordingRemoteInput | null;
  analyticParams?: AnalyticParams;
  perimeters?: Perimeters;
  searchIndex?: SearchIndexConfig | null;
  speakerRule?: SpeakerRuleInput | null;
  actionRule?: ActionRuleInput | null;
  cameraEvents?: CameraEventsInput | null;
};

export const createCamera = async (serverId: string, payload: CreatePayload) =>
  (
    await http.post<CameraRecord>(
      `/api/edge-servers/${serverId}/devices`,
      payload,
    )
  ).data;

export const updateCamera = async (
  camera: CameraRecord,
  payload: UpdatePayload,
) =>
  (
    await http.patch<CameraRecord>(
      `/api/edge-servers/${camera.edgeServerId}/devices/${camera.id}`,
      payload,
    )
  ).data;

export const deleteCamera = async (camera: CameraRecord) => {
  await http.delete(
    `/api/edge-servers/${camera.edgeServerId}/devices/${camera.id}`,
  );
};
