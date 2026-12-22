export { EdgeStatusConnector } from "./components/edge-status-connector";
export { StreamDetections } from "./components/stream-detections";
export { PlaybackBoxLayer } from "./components/playback-box-layer";
export { usePlaybackBoxes } from "./hooks/use-playback-boxes";

export {
  closePlaybackBoxes,
  resetPlaybackFrame,
} from "./lib/playback-box-store";

export { useRecognitions } from "./hooks/use-recognitions";
export type { RecognitionEntry } from "./lib/recognition-store";

export {
  useAlarmEvents,
  useAnalyticCatalog,
  useBodyworn,
  useDeviceFault,
  useEdgeCameraEvents,
  useDeviceFaulty,
  useEdgeRecording,
  useEdgeSearchIndex,
  useEdgeStatus,
  useNvrHealth,
  useRecordingDevice,
  useServerOnline,
  useTalkSupported,
} from "./hooks/use-edge-status";

export type {
  AlarmEventSpec,
  BodywornState,
  CameraEventsStatus,
  DetailField,
  DetailFieldType,
  EdgeEntry,
  EdgeRecording,
  NvrHealth,
  ParamSpec,
  PlaybackSession,
  PtzPreset,
  RecordingRange,
  RecordingRemoteStatus,
  RecordingStream,
  SearchIndexStatus,
} from "./types";

export {
  type EdgeBackupLive,
  type EdgeEvent,
  subscribeEdgeEvents,
  subscribeEdgeReconnect,
  subscribeEdgeScan,
  subscribeEdgeTalk,
} from "./lib/edge-event-bus";

export { ulid } from "./lib/ulid";

export type {
  EdgeAlarmMessage,
  EdgeCameraEventMessage,
  EdgeClipMessage,
} from "./schemas/edge-message";

export {
  getEdgeStatus,
  sendEdgeAudio,
  sendEdgeCommand,
  subscribeEdgeStatus,
} from "./lib/edge-status-store";

export {
  controlPlayback,
  startClipPlayback,
  startPlayback,
  stopPlayback,
} from "./lib/playback-commands";

export { startDeviceScan, stopDeviceScan } from "./lib/scan-commands";

export {
  type EdgeScanResult,
  type EdgeScanState,
  scanResultSchema,
  scanStateSchema,
} from "./schemas/edge-message";

export { queryRecording } from "./lib/recording-query";

export {
  callPtzPreset,
  deletePtzPreset,
  focusPtz,
  homePtz,
  listPtzPresets,
  movePtz,
  setPtzPreset,
  stopPtz,
} from "./lib/ptz-commands";

export { getRecordingDevice } from "./lib/edge-status-store";
