import { z } from "zod";
import {
  CAMERA_EVENT_STORE,
  CAMERA_EVENT_TOPIC,
  type CameraEventFeed,
  type CameraEventOrigin,
  type CameraEvents,
  type CameraEventsInput,
  DEFAULT_CAMERA_EVENT_PORT,
  MAX_CAMERA_EVENT_PORT,
  MAX_CAMERA_EVENT_TOPIC_LENGTH,
  MAX_CAMERA_EVENT_TOPICS,
  MIN_CAMERA_EVENT_PORT,
} from "@/lib/api/camera-events";

export type CameraEventsDraft = {
  isOn: boolean;
  origin: CameraEventOrigin;
  feed: CameraEventFeed;
  port: number;
  topics: string[];
  store: string[];
};

export const OFF_CAMERA_EVENTS: CameraEventsDraft = {
  isOn: false,
  origin: "camera",
  feed: "pull",
  port: DEFAULT_CAMERA_EVENT_PORT,
  topics: [],
  store: [],
};

export const toCameraEventsDraft = (
  events: CameraEvents | null | undefined,
): CameraEventsDraft =>
  events
    ? {
        isOn: events.isEnabled,
        origin: events.origin,
        feed: events.feed,
        port: events.port ?? DEFAULT_CAMERA_EVENT_PORT,
        topics: events.topics,
        store: events.store,
      }
    : OFF_CAMERA_EVENTS;

const isCovered = (entry: string, topics: string[]) => {
  if (topics.length === 0) return true;
  if (!entry.endsWith("*")) return topics.includes(entry);
  const prefix = entry.slice(0, -1);
  return topics.some((topic) => topic.startsWith(prefix));
};

export const readsPort = (draft: Pick<CameraEventsDraft, "origin" | "feed">) =>
  draft.origin === "camera" && draft.feed === "pull";

const tooLong = `Each topic must be at most ${MAX_CAMERA_EVENT_TOPIC_LENGTH} characters.`;

export const cameraEventsDraftSchema = z
  .object({
    isOn: z.boolean(),
    origin: z.enum(["camera", "nvr"]),
    feed: z.enum(["pull", "metadata"]),
    port: z.number().catch(Number.NaN),
    topics: z.array(z.string()),
    store: z.array(z.string()),
  })
  .superRefine((draft, context) => {
    if (!draft.isOn) return;
    const fail = (path: string, message: string) =>
      context.addIssue({ code: "custom", path: [path], message });
    if (readsPort(draft)) {
      const port = z
        .number()
        .int()
        .min(MIN_CAMERA_EVENT_PORT)
        .max(MAX_CAMERA_EVENT_PORT)
        .safeParse(draft.port);
      if (!port.success) fail("port", "Enter a port from 1 to 65535.");
    }
    if (draft.topics.length > MAX_CAMERA_EVENT_TOPICS) {
      fail("topics", `Choose at most ${MAX_CAMERA_EVENT_TOPICS} topics.`);
    } else if (
      draft.topics.some(
        (topic) =>
          topic.length > MAX_CAMERA_EVENT_TOPIC_LENGTH ||
          !CAMERA_EVENT_TOPIC.test(topic),
      )
    ) {
      fail("topics", tooLong);
    }
    if (draft.store.length > MAX_CAMERA_EVENT_TOPICS) {
      fail("store", `Choose at most ${MAX_CAMERA_EVENT_TOPICS} topics.`);
    } else if (draft.store.some((entry) => !CAMERA_EVENT_STORE.test(entry))) {
      fail("store", "A stored topic is not valid.");
    } else if (draft.store.some((entry) => !isCovered(entry, draft.topics))) {
      fail("store", "Stored topics must be among the topics to read.");
    }
  });

export const toCameraEventsPayload = (
  draft: CameraEventsDraft,
): CameraEventsInput => ({
  isEnabled: true,
  origin: draft.origin,
  feed:
    draft.origin === "camera" && draft.feed === "metadata"
      ? "metadata"
      : undefined,
  port: readsPort(draft) ? draft.port : undefined,
  topics: draft.topics.length > 0 ? draft.topics : undefined,
  store: draft.store.length > 0 ? draft.store : undefined,
});
