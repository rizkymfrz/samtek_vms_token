import type { MqttClient } from "mqtt";
import { connectMqtt } from "./browser-client";

let client: MqttClient | null | undefined;

export const sharedMqtt = () => {
  if (client === undefined) client = connectMqtt();
  return client;
};
