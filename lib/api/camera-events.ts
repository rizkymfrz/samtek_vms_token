import { z } from "zod";

export const CAMERA_EVENT_ORIGINS = ["camera", "nvr"] as const;
export const CAMERA_EVENT_FEEDS = ["pull", "metadata"] as const;
export const DEFAULT_CAMERA_EVENT_PORT = 80;
export const MIN_CAMERA_EVENT_PORT = 1;
export const MAX_CAMERA_EVENT_PORT = 65535;
export const MAX_CAMERA_EVENT_TOPICS = 64;
export const MAX_CAMERA_EVENT_TOPIC_LENGTH = 256;
export const CAMERA_EVENT_TOPIC = /^[!-)+-{}-~]+$/;
export const CAMERA_EVENT_STORE = /^[!-)+-{}-~]+\*?$/;

export type CameraEventOrigin = (typeof CAMERA_EVENT_ORIGINS)[number];
export type CameraEventFeed = (typeof CAMERA_EVENT_FEEDS)[number];

export const cameraEventsSchema = z.object({
  isEnabled: z.boolean(),
  origin: z.enum(CAMERA_EVENT_ORIGINS).catch("camera"),
  feed: z.enum(CAMERA_EVENT_FEEDS).catch("pull"),
  port: z.number().int().nullable().default(null),
  topics: z.array(z.string()).default([]),
  store: z.array(z.string()).default([]),
});

export type CameraEvents = z.output<typeof cameraEventsSchema>;

const topicList = z
  .array(z.string().max(MAX_CAMERA_EVENT_TOPIC_LENGTH))
  .max(MAX_CAMERA_EVENT_TOPICS);

export const cameraEventsInputSchema = z.strictObject({
  isEnabled: z.boolean(),
  origin: z.enum(CAMERA_EVENT_ORIGINS).optional(),
  feed: z.enum(CAMERA_EVENT_FEEDS).optional(),
  port: z
    .number()
    .int()
    .min(MIN_CAMERA_EVENT_PORT)
    .max(MAX_CAMERA_EVENT_PORT)
    .optional(),
  topics: topicList.optional(),
  store: topicList.optional(),
});

export type CameraEventsInput = z.output<typeof cameraEventsInputSchema>;
