import type { CameraRecord } from "@/features/cameras";
import type { ActionRule } from "@/lib/api/action-rule";
import type { AnalyticParams } from "@/lib/api/analytic-params";
import type { CameraEvents } from "@/lib/api/camera-events";
import type { Perimeters } from "@/lib/api/perimeters";
import type { RecordingRemote } from "@/lib/api/recording-remote";
import type { SearchIndexConfig } from "@/lib/api/search-index";
import type { SpeakerRule } from "@/lib/api/speaker-rule";
import type { DeviceState } from "@/lib/device-state";

export type StreamState = DeviceState;

export type CameraDetail = {
  id: string;
  edgeServerId: string;
  name: string;
  serverName: string;
  sourceMain: string;
  sourceSub: string | null;
  sourceThird: string | null;
  isRecordingEnabled: boolean;
  recordingRemote: RecordingRemote | null | undefined;
  applyStatus: CameraRecord["applyStatus"];
  applyError: CameraRecord["applyError"];
  analyticId: string | null;
  isEnabled: boolean;
  isServerActive: boolean;
  isServerOnline: boolean;
  hasSubStream: boolean;
  webrtcUrl: string | null;
  webrtcUrlLocal: string | null;
  analyticParams: AnalyticParams;
  perimeters: Perimeters;
  searchIndex: SearchIndexConfig | null | undefined;
  speakerRule: SpeakerRule | null | undefined;
  actionRule: ActionRule | null | undefined;
  cameraEvents: CameraEvents | null | undefined;
};

export type Tool = "line" | "polygon" | null;
export type Selection = { kind: "area" | "line"; index: number } | null;
