const KIND_LABEL: Record<string, string> = {
  video_source_motion_alarm: "Motion",
  rule_engine_cell_motion_detector_motion: "Cell motion",
  rule_engine_tamper_detector_tamper: "Tamper",
  audio_analytics_audio_detected_sound: "Sound detected",
  video_source_video_loss_alarm: "Video loss",
  rule_engine_line_detector_crossed: "Line crossed",
  rule_engine_field_detector_objects_inside: "Objects inside an area",
  rule_engine_face_recognition_detector_object_is_recognized: "Face recognized",
  user_alarm_iva_human_shape_detect: "Human detected",
};

const sentenceCase = (value: string) => {
  const text = value.replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const kindLabel = (kind: string) =>
  KIND_LABEL[kind] ?? sentenceCase(kind);

export const OPERATION_LABEL: Record<string, string> = {
  changed: "Changed",
  initialized: "Initial state",
  deleted: "Removed",
};

export const operationLabel = (operation: string) =>
  OPERATION_LABEL[operation] ?? sentenceCase(operation);

const keyLabel = (key: string) =>
  sentenceCase(key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase());

export const detailLines = (data: Record<string, string>) =>
  Object.entries(data).map(([key, value]) => `${keyLabel(key)}: ${value}`);
