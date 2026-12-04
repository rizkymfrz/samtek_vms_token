"use client";
import { isAxiosError } from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { messageOf } from "@/lib/axios/browser-client";
import {
  cancelExport,
  createExport,
  fetchExport,
} from "../services/export-api";
import type { ExportCamera, ExportJob } from "../types";

const POLL_MS = 1000;
const BUSY_RETRY_MS = 3000;
const BUSY_RETRIES = 60;

export type ExportItem = {
  camera: ExportCamera;
  status: "waiting" | "pending" | "ready" | "failed";
  job: ExportJob | null;
  error: string | null;
};

export const itemKey = (camera: ExportCamera) =>
  `${camera.edgeId}:${camera.deviceId}`;

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });

type Run = {
  abort: AbortController;
  active: Map<string, { edgeId: string; exportId: string }>;
};

export const useRecordingExports = () => {
  const [items, setItems] = useState<ExportItem[] | null>(null);
  const run = useRef<Run | null>(null);
  const patch = useCallback((key: string, change: Partial<ExportItem>) => {
    setItems(
      (current) =>
        current?.map((item) =>
          itemKey(item.camera) === key ? { ...item, ...change } : item,
        ) ?? null,
    );
  }, []);
  const runOne = useCallback(
    async (camera: ExportCamera, since: Date, until: Date, current: Run) => {
      const { active } = current;
      const { signal } = current.abort;
      const key = itemKey(camera);
      patch(key, { status: "pending" });
      try {
        let job: ExportJob | null = null;
        for (let attempt = 0; !job; attempt += 1) {
          try {
            job = await createExport({
              edgeId: camera.edgeId,
              deviceId: camera.deviceId,
              stream: camera.stream,
              since,
              until,
            });
          } catch (error) {
            const isBusy =
              isAxiosError(error) && error.response?.status === 429;
            if (!isBusy || attempt >= BUSY_RETRIES) throw error;
            await wait(BUSY_RETRY_MS, signal);
            if (signal.aborted) return;
          }
        }
        if (signal.aborted) {
          void cancelExport(camera.edgeId, job.id).catch(() => undefined);
          return;
        }
        active.set(key, { edgeId: camera.edgeId, exportId: job.id });
        patch(key, { job });
        while (job.status === "pending") {
          await wait(POLL_MS, signal);
          if (signal.aborted) return;
          job = await fetchExport(camera.edgeId, job.id);
          patch(key, { job });
        }
        active.delete(key);
        patch(key, {
          status: job.status === "ready" ? "ready" : "failed",
          error:
            job.status === "failed"
              ? (job.problem ?? "Failed to export the recording.")
              : null,
        });
      } catch (error) {
        active.delete(key);
        const isNoRecording =
          isAxiosError(error) && error.response?.status === 422;
        patch(key, {
          status: "failed",
          error: isNoRecording
            ? "No recording in this time range."
            : messageOf(error),
        });
      }
    },
    [patch],
  );
  const start = useCallback(
    (cameras: ExportCamera[], since: Date, until: Date) => {
      const current: Run = { abort: new AbortController(), active: new Map() };
      run.current = current;
      setItems(
        cameras.map((camera) => ({
          camera,
          status: "waiting",
          job: null,
          error: null,
        })),
      );
      const byEdge = new Map<string, ExportCamera[]>();
      for (const camera of cameras) {
        byEdge.set(camera.edgeId, [
          ...(byEdge.get(camera.edgeId) ?? []),
          camera,
        ]);
      }
      for (const group of byEdge.values()) {
        void (async () => {
          for (const camera of group) {
            if (current.abort.signal.aborted) return;
            await runOne(camera, since, until, current);
          }
        })();
      }
    },
    [runOne],
  );
  const cancel = useCallback(() => {
    const current = run.current;
    run.current = null;
    if (current) {
      current.abort.abort();
      for (const { edgeId, exportId } of current.active.values()) {
        void cancelExport(edgeId, exportId).catch(() => undefined);
      }
    }
    setItems(null);
  }, []);
  useEffect(() => cancel, [cancel]);
  return {
    items,
    isRunning:
      items?.some(
        (item) => item.status === "waiting" || item.status === "pending",
      ) ?? false,
    start,
    cancel,
  };
};
