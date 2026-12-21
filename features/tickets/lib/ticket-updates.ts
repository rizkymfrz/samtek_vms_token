import type { MqttClient } from "mqtt";
import { mqttConfig } from "@/config/mqtt";
import { sharedMqtt } from "@/lib/mqtt/shared-client";
import { ticketUpdatedMessageSchema } from "../schemas/ticket";

const TICKETS_PREFIX = "samtek/v1/tickets/";
const TICKETS_TOPIC = `${TICKETS_PREFIX}+`;

type Listener = () => void;

const listeners = new Set<Listener>();

let client: MqttClient | null = null;

const notify = () => {
  for (const listener of listeners) listener();
};

const receive = (topic: string, payload: Uint8Array) => {
  if (!topic.startsWith(TICKETS_PREFIX)) return;
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder().decode(payload));
  } catch {
    return;
  }
  const message = ticketUpdatedMessageSchema.safeParse(json);
  if (!message.success) return;
  notify();
};

let hasConnected = false;

const onConnect = () => {
  client?.subscribe(TICKETS_TOPIC, { qos: 1 });
  if (hasConnected) notify();
  hasConnected = true;
};

const onError = (error: Error) =>
  console.error("[tickets] broker error:", error.message);

const start = () => {
  client = sharedMqtt();
  hasConnected = false;
  client?.on("connect", onConnect);
  client?.on("message", receive);
  client?.on("error", onError);
  if (client?.connected) onConnect();
};

const stop = () => {
  client?.off("connect", onConnect);
  client?.off("message", receive);
  client?.off("error", onError);
  client?.unsubscribe(TICKETS_TOPIC);
  client = null;
};

export const hasTicketUpdates = mqttConfig !== null;

export const subscribeTicketUpdates = (listener: Listener) => {
  listeners.add(listener);
  if (listeners.size === 1) start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stop();
  };
};
