"use client";
import { CctvOffIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  ToastClose,
  ToastContent,
  ToastDescription,
  Toaster,
  ToastTitle,
} from "@/components/ui/toast";
import {
  useDeviceFault,
  useEdgeStatus,
  useServerOnline,
} from "@/features/edge-status";
import { useDeviceList } from "../hooks/use-device-list";
import { cameraState } from "../lib/camera-state";
import {
  lossNotices,
  type LostCamera,
  newlyLost,
  noticeText,
} from "../lib/stream-loss";
import { streamLossToast } from "../lib/stream-loss-toast";

const BATCH_MS = 2000;

type NoticeData = { href: string };

export const StreamLossNotice = () => {
  const router = useRouter();
  const { data } = useDeviceList();
  const { isConnected } = useEdgeStatus();
  const serverOnline = useServerOnline();
  const fault = useDeviceFault();
  const previous = useRef<Set<string>>(new Set());
  const open = useRef(new Map<string, string[]>());
  const queue = useRef<LostCamera[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (!data || !isConnected) return;
    const servers = data.servers.map((server) => ({
      ...server,
      online: serverOnline(server, server.online),
    }));
    const lost = new Map<string, LostCamera>();
    for (const camera of data.cameras) {
      const state = cameraState(
        { ...camera, fault: fault(camera.edgeServerId, camera.id) },
        servers,
      );
      if (state !== "stream-offline") continue;
      lost.set(camera.id, {
        id: camera.id,
        name: camera.name,
        serverId: camera.edgeServerId,
        serverName:
          servers.find((s) => s.id === camera.edgeServerId)?.name ??
          "this server",
      });
    }
    const fresh = newlyLost(previous.current, lost);
    previous.current = new Set(lost.keys());
    for (const [id, cameras] of open.current) {
      if (cameras.some((cameraId) => lost.has(cameraId))) continue;
      streamLossToast.close(id);
      open.current.delete(id);
    }
    if (fresh.length === 0) return;
    queue.current = [...queue.current, ...fresh];
    timer.current ??= setTimeout(() => {
      timer.current = undefined;
      const batch = queue.current.filter((c) => previous.current.has(c.id));
      queue.current = [];
      for (const notice of lossNotices(batch)) {
        const cameras =
          notice.kind === "camera" ? [notice.camera] : notice.cameras;
        streamLossToast.close(notice.id);
        streamLossToast.add({
          id: notice.id,
          type: "warning",
          timeout: 0,
          ...noticeText(notice),
          data: {
            href:
              notice.kind === "camera"
                ? `/cameras/${notice.camera.id}`
                : "/cameras",
          } satisfies NoticeData,
        });
        open.current.set(
          notice.id,
          cameras.map((c) => c.id),
        );
      }
    }, BATCH_MS);
  }, [data, isConnected, serverOnline, fault]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Toaster
      side="top"
      toastManager={streamLossToast}
      renderToast={(toast) => (
        <ToastContent className="p-0">
          <button
            type="button"
            className="flex w-full items-center gap-2 p-4 pr-16 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
            onClick={() => {
              router.push((toast.data as NoticeData).href);
              streamLossToast.close(toast.id);
            }}
          >
            <CctvOffIcon className="size-4 shrink-0" aria-hidden="true" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <ToastTitle />
              <ToastDescription />
            </div>
          </button>
          <ToastClose className="absolute top-2 right-2" />
        </ToastContent>
      )}
    />
  );
};
