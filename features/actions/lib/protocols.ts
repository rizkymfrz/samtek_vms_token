import type { ActionProtocol, ActionRecord } from "../types";

export const PROTOCOL_LABEL: Record<ActionProtocol, string> = {
  http: "HTTP",
  websocket: "WebSocket",
  modbus_tcp: "Modbus TCP",
};

export const targetOf = (action: ActionRecord) =>
  action.protocol === "modbus_tcp"
    ? `${action.settings.host}:${action.settings.port}`
    : action.settings.url;
