import { z } from "zod";

const bytes = z.number().int().nonnegative();

export const edgeStatusSchema = z.object({
  type: z.literal("edge.status"),
  data: z.object({
    edge_id: z.string(),
    uptime_seconds: bytes,
    cpu: z
      .object({
        usage_percent: z.number().min(0).max(100),
        temperature_c: z.number().optional(),
      })
      .optional(),
    memory: z.object({ used_bytes: bytes, total_bytes: bytes }).optional(),
    storage: z
      .object({
        total_bytes: bytes,
        free_bytes: bytes,
        recordings_bytes: bytes.optional(),
        analytics_bytes: bytes.optional(),
        recordings_retention_days: z.number().int().nonnegative().optional(),
      })
      .optional(),
  }),
});

const paramSpecSchema = z.object({
  type: z.enum(["boolean", "integer", "number", "string", "array"]).optional(),
  enum: z.array(z.string()).optional(),
  items: z.object({ enum: z.array(z.string()).optional() }).optional(),
  format: z.string().optional(),
  "x-widget": z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  minimum: z.number().optional(),
  maximum: z.number().optional(),
  default: z.unknown().optional(),
});

const announcedAnalyticSchema = z.object({
  id: z.string(),
  name: z.string(),
  supports_search_index: z.boolean().optional().catch(undefined),
  event_schemas: z
    .record(
      z.string(),
      z.object({
        properties: z
          .record(z.string(), z.object({ type: z.string().optional() }))
          .optional(),
      }),
    )
    .optional()
    .catch(undefined),
  params_schema: z
    .object({ properties: z.record(z.string(), paramSpecSchema).optional() })
    .optional(),
});

export type AnnouncedAnalytic = z.infer<typeof announcedAnalyticSchema>;

const bodywornSchema = z.object({
  online: z.boolean().optional(),
  network: z.string().min(1).optional().catch(undefined),
  police_number: z.string().min(1).optional().catch(undefined),
  name: z.string().min(1).optional().catch(undefined),
  battery_percent: z.number().min(0).max(100).optional(),
  position: z
    .object({
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      fixed_at: z.iso.datetime().optional(),
    })
    .optional()
    .catch(undefined),
});

export const edgeStateSchema = z.object({
  type: z.literal("edge.state"),
  data: z.object({
    edge_id: z.string(),
    online: z.boolean(),
    analytics: z.array(announcedAnalyticSchema).optional().catch(undefined),
    devices: z
      .array(
        z.object({
          device_id: z.string(),
          status: z.string(),
          reason: z.string().optional().catch(undefined),
          talk: z
            .object({ supported: z.boolean() })
            .optional()
            .catch(undefined),
          bodyworn: bodywornSchema.optional().catch(undefined),
          search_index: z
            .object({
              status: z.enum(["disabled", "starting", "active", "unavailable"]),
              detail: z.string().optional(),
            })
            .optional()
            .catch(undefined),
        }),
      )
      .optional()
      .catch(undefined),
    recording: z
      .object({
        available: z.boolean(),
        retention_days: z.number().int().positive().optional(),
      })
      .optional()
      .catch(undefined),
    search_index: z
      .object({
        available: z.boolean(),
        retention_days: z.number().int().positive().optional(),
      })
      .optional()
      .catch(undefined),
    nvrs: z
      .array(
        z.object({
          nvr_id: z.string(),
          enabled: z.boolean(),
          status: z.enum(["online", "offline", "unknown"]).catch("unknown"),
          reason: z.string().optional().catch(undefined),
        }),
      )
      .optional()
      .catch(undefined),
    camera_events: z
      .array(
        z.object({
          device_id: z.string(),
          status: z.enum(["connecting", "connected", "error"]),
          reason: z.string().optional().catch(undefined),
          since: z.iso.datetime(),
        }),
      )
      .optional()
      .catch(undefined),
  }),
});

export const recordingStatusSchema = z.object({
  type: z.literal("recording.status"),
  data: z.object({
    edge_id: z.string(),
    devices: z.array(
      z.object({
        device_id: z.string(),
        enabled: z.boolean(),
        state: z.enum(["off", "idle", "recording", "stalled"]),
        oldest_at: z.iso.datetime().optional(),
        newest_at: z.iso.datetime().optional(),
        bytes: bytes.optional(),
        remote: z
          .object({
            nvr_id: z.string(),
            channel_state: z.enum([
              "mapped",
              "not_found",
              "ambiguous",
              "nvr_unavailable",
            ]),
            channel: z.number().int().optional(),
            reason: z.string().optional(),
          })
          .optional()
          .catch(undefined),
      }),
    ),
  }),
});

export const recordingResultSchema = z.object({
  device_id: z.string(),
  stream: z.enum(["main", "sub", "third"]),
  segment_seconds: z.number().int().positive(),
  ranges: z.array(z.object({ from: z.iso.datetime(), to: z.iso.datetime() })),
});

export type EdgeStatusMessage = z.infer<typeof edgeStatusSchema>["data"];

export const edgeResultSchema = z.object({
  type: z.literal("result"),
  reply_to: z.string(),
  data: z.object({
    ok: z.boolean(),
    error: z.object({ code: z.string(), message: z.string() }).optional(),
    recording: z.unknown().optional(),
    playback: z.unknown().optional(),
    talk: z.unknown().optional(),
    ptz: z.unknown().optional(),
  }),
});

export const playbackResultSchema = z.object({
  session_id: z.string(),
  app: z.string().min(1),
  stream: z.string().min(1),
  state: z.enum(["playing", "paused", "ended"]),
  position: z.iso.datetime(),
  speed: z.number().positive(),
  boxes: z.boolean().optional(),
});

const ptzPresetSchema = z.object({
  token: z.string().min(1),
  name: z.string(),
});

export const ptzResultSchema = z.object({
  presets: z.array(ptzPresetSchema).optional(),
  preset: ptzPresetSchema.optional(),
});

export const scanResultSchema = z.object({
  type: z.literal("device.scan_result"),
  data: z.object({
    scan_id: z.string().min(1),
    host: z.string().min(1),
    port: z.number().int().min(1).max(65535),
    discovered_via: z.enum([
      "ws_discovery",
      "tcp_scan",
      "ws_discovery+tcp_scan",
    ]),
    onvif: z.boolean(),
    manufacturer: z.string().optional(),
    model: z.string().optional(),
    serial: z.string().optional(),
    credential_id: z.string().optional(),
    profiles: z
      .array(
        z.object({
          token: z.string(),
          name: z.string(),
          stream_uri: z.string().min(1).optional(),
        }),
      )
      .optional(),
  }),
});

export const scanStateSchema = z.object({
  type: z.literal("device.scan_state"),
  data: z.object({
    scan_id: z.string().min(1),
    state: z.enum(["running", "completed", "cancelled", "failed"]),
    scanned: z.number().int().nonnegative(),
    total_hosts: z.number().int().nonnegative(),
    found: z.number().int().nonnegative(),
    duration_ms: z.number().int().nonnegative().optional(),
  }),
});

export type EdgeScanResult = z.infer<typeof scanResultSchema>["data"];
export type EdgeScanState = z.infer<typeof scanStateSchema>["data"];
export type EdgeResultData = z.infer<typeof edgeResultSchema>["data"];

const ratio = z.number().min(0).max(1);

const detectionObjectSchema = z.object({
  label: z.string().min(1),
  confidence: z.number().min(0).max(1),
  track_id: z.number().int().nonnegative().optional(),
  bbox: z.object({ x1: ratio, y1: ratio, x2: ratio, y2: ratio }),
  missing_items: z.array(z.string()).optional(),
  ppe: z
    .object({
      status: z.string(),
      required: z.array(z.string()).optional(),
      missing: z.array(z.string()).optional(),
    })
    .optional(),
  status: z.enum(["unknown", "ok", "warning", "alert"]).optional(),
  score: z.number().optional(),
  people_count: z.number().int().nonnegative().optional(),
  people_limit: z.number().int().nonnegative().optional(),
  stay_seconds: z.number().nonnegative().optional(),
  max_stay_seconds: z.number().positive().optional(),
  over_limit: z.boolean().optional(),
  keypoints: z.array(z.tuple([z.number(), z.number(), z.number()])).optional(),
});

export type DetectionObjectMessage = z.infer<typeof detectionObjectSchema>;

export const detectionBboxesSchema = z.object({
  type: z.literal("detection.bboxes"),
  data: z.object({
    device_id: z.string(),
    frame_ts: z.string(),
    objects: z.array(detectionObjectSchema),
  }),
});

export const playbackBboxesSchema = z.object({
  type: z.literal("playback.bboxes"),
  data: z.object({
    session_id: z.string().min(1),
    from: z.iso.datetime(),
    until: z.iso.datetime(),
    reset: z.boolean().optional(),
    status: z.string().optional(),
    frames: z.array(
      z.object({
        frame_ts: z.iso.datetime(),
        objects: z.array(detectionObjectSchema),
      }),
    ),
  }),
});

const eventEnvelope = {
  id: z.string().min(1),
};

const evidenceImageSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export const eventAlarmSchema = z.object({
  type: z.literal("event.alarm"),
  ...eventEnvelope,
  data: z.object({
    event_id: z.string().min(1),
    device_id: z.string().min(1),
    occurred_at: z.iso.datetime(),
    analytic_id: z.string().min(1),
    kind: z.string(),
    title: z.string(),
    description: z.string().default(""),
    risk_level: z.enum(["low", "medium", "high"]),
    object: z
      .object({
        label: z.string(),
        confidence: z.number(),
        track_id: z.number().optional(),
      })
      .optional(),
    perimeter: z.object({ shape: z.string(), name: z.string() }).optional(),
    detail: z
      .record(
        z.string(),
        z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]),
      )
      .default({}),
    image: evidenceImageSchema.optional().catch(undefined),
  }),
});

export const eventClipSchema = z.object({
  type: z.literal("event.clip"),
  ...eventEnvelope,
  data: z.object({
    event_id: z.string().min(1),
    device_id: z.string().min(1),
    status: z.enum(["ready", "failed"]),
    clip: z
      .object({
        offset_seconds: z.number(),
        duration_seconds: z.number(),
        window_start_seconds: z.number().optional(),
        window_seconds: z.number().optional(),
      })
      .optional(),
  }),
});

const recognitionResult = z.record(z.string(), z.unknown());

export const eventRecognitionSchema = z.object({
  type: z.literal("event.recognition"),
  ...eventEnvelope,
  data: z.object({
    event_id: z.string().min(1),
    device_id: z.string().min(1),
    occurred_at: z.iso.datetime(),
    recognizer: z.string().min(1),
    object: z.object({
      label: z.string(),
      confidence: z.number(),
    }),
    result: recognitionResult.default({}),
  }),
});

export const eventCameraSchema = z.object({
  type: z.literal("event.camera"),
  ...eventEnvelope,
  data: z.object({
    event_id: z.string().min(1),
    device_id: z.string().min(1).optional(),
    occurred_at: z.iso.datetime(),
    kind: z.string(),
    topic: z.string(),
    operation: z.string(),
    source: z.record(z.string(), z.string()).catch({}),
    data: z.record(z.string(), z.string()).catch({}),
  }),
});

export const edgeBackupSchema = z.object({
  type: z.enum(["edge.backup", "edge.backup_disks"]),
  ...eventEnvelope,
  data: z.object({
    edge_id: z.string().min(1),
    state: z.string().optional(),
    planned_files: z.number().int().nonnegative().optional(),
    planned_bytes: z.number().nonnegative().optional(),
    copied_files: z.number().int().nonnegative().optional(),
    copied_bytes: z.number().nonnegative().optional(),
    bytes_per_second: z.number().nonnegative().optional(),
    eta_seconds: z.number().nonnegative().optional(),
  }),
});

export type EdgeAlarmMessage = z.output<typeof eventAlarmSchema>["data"];
export type EdgeClipMessage = z.output<typeof eventClipSchema>["data"];

export type EdgeRecognitionMessage = z.output<
  typeof eventRecognitionSchema
>["data"];

export type EdgeCameraEventMessage = z.output<typeof eventCameraSchema>["data"];
