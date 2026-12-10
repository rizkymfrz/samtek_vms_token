import type { RecordingRemoteStatus } from "@/features/edge-status";

export type RemoteLine = {
  dot: "live" | "caution" | "danger";
  text: string;
};

const NOT_FOUND: Record<string, string> = {
  no_channel_has_this_ip:
    "No channel on the NVR has the IP address of this camera. Enter the channel.",
  host_not_ip:
    "The main stream address is a name, not an IPv4 address. Enter the channel.",
  no_rtsp_source: "The main stream is not an RTSP address. Enter the channel.",
};

const UNAVAILABLE: Record<string, string> = {
  nvr_not_known: "The edge server does not know this NVR yet.",
  nvr_disabled: "This NVR is disabled.",
  kind_differs: "This NVR is of another kind than the camera expects.",
  channels_unreadable: "The channels of this NVR cannot be read.",
};

export const remoteLine = (
  remote: RecordingRemoteStatus | null,
  nvrId: string,
): RemoteLine | null => {
  if (!remote || remote.nvrId !== nvrId) return null;
  const reason = remote.reason ?? "";
  if (remote.channelState === "mapped") {
    return {
      dot: "live",
      text:
        remote.channel === null
          ? "Found on a channel of the NVR."
          : `Found on channel ${remote.channel} of the NVR.`,
    };
  }
  if (remote.channelState === "ambiguous") {
    return {
      dot: "caution",
      text: "Several channels have the IP address of this camera. Enter the channel.",
    };
  }
  if (remote.channelState === "not_found") {
    return {
      dot: "caution",
      text:
        NOT_FOUND[reason] ??
        "The edge server did not find this camera on the NVR.",
    };
  }
  return {
    dot: "danger",
    text: UNAVAILABLE[reason] ?? "The NVR is not available.",
  };
};
