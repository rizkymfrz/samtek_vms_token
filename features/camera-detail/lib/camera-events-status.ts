import type { CameraEventsStatus } from "@/features/edge-status";

export type CameraEventsLine = {
  dot: "live" | "caution" | "danger";
  text: string;
};

const REASONS: Record<string, string> = {
  no_host: "The main stream has no address.",
  no_credentials: "The main stream has no user name or password.",
  resolving: "Finding this camera on the NVR…",
  no_channel: "The NVR channel of this camera is not known. Enter the channel.",
  nvr_not_known: "The edge server does not know this NVR yet.",
  nvr_disabled: "This NVR is disabled.",
  channels_unreadable: "The channels of this NVR cannot be read.",
  not_found: "The edge server did not find this camera on the NVR.",
  ambiguous:
    "Several channels have the IP address of this camera. Enter the channel.",
  no_rtsp_source: "The main stream is not an RTSP address. Enter the channel.",
  unauthorized: "The camera rejected the user name or password.",
};

export const cameraEventsLine = (
  status: CameraEventsStatus | null,
): CameraEventsLine | null => {
  if (!status) return null;
  if (status.status === "connected") {
    return { dot: "live", text: "Reading events from the camera." };
  }
  if (status.status === "connecting") {
    return { dot: "caution", text: "Connecting…" };
  }
  return {
    dot: "danger",
    text:
      (status.reason && REASONS[status.reason]) ??
      "The events cannot be read right now.",
  };
};
