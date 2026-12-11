"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  closePlaybackBoxes,
  controlPlayback,
  type PlaybackSession,
  type RecordingStream,
  resetPlaybackFrame,
  startPlayback,
  stopPlayback,
} from "@/features/edge-status";
import { isFrameTimeSupported } from "@/features/live";

const STATUS_MS = 5000;
const TICK_MS = 1000;
const newSessionId = () => `vms-${Math.random().toString(16).slice(2, 12)}`;

export const usePlaybackSession = (
  edgeId: string,
  deviceId: string,
  stream: RecordingStream,
  isRemote = false,
) => {
  const [sessionId] = useState(newSessionId);
  const [session, setSession] = useState<PlaybackSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyCount, setBusyCount] = useState(0);
  const [now, setNow] = useState(0);
  const hasStarted = useRef(false);
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const isPlaying = session?.state === "playing";
  const isBusy = busyCount > 0;
  const enqueue = useCallback(<T>(task: () => Promise<T>) => {
    const next = chain.current.then(task, task);
    chain.current = next.catch(() => undefined);
    return next;
  }, []);
  const run = useCallback(
    (command: () => Promise<PlaybackSession>) => {
      setBusyCount((count) => count + 1);
      return enqueue(async () => {
        setError(null);
        try {
          const next = await command();
          setSession(next);
          return next;
        } catch (failure) {
          setError(
            failure instanceof Error
              ? failure.message
              : "Failed to play the recording.",
          );
          return null;
        } finally {
          setBusyCount((count) => count - 1);
        }
      });
    },
    [enqueue],
  );
  const seek = useCallback(
    async (at: Date) => {
      resetPlaybackFrame(sessionId);
      const moved = await run(async () => {
        if (!hasStarted.current) {
          hasStarted.current = true;
          try {
            return await startPlayback(
              edgeId,
              sessionId,
              deviceId,
              stream,
              at,
              isFrameTimeSupported() && !isRemote,
            );
          } catch (failure) {
            hasStarted.current = false;
            throw failure;
          }
        }
        return controlPlayback(edgeId, sessionId, "seek", { at });
      });
      if (moved?.state === "paused") {
        await run(() => controlPlayback(edgeId, sessionId, "resume"));
      }
    },
    [edgeId, sessionId, deviceId, stream, isRemote, run],
  );
  const pause = useCallback(
    () => run(() => controlPlayback(edgeId, sessionId, "pause")),
    [edgeId, sessionId, run],
  );
  const resume = useCallback(
    () => run(() => controlPlayback(edgeId, sessionId, "resume")),
    [edgeId, sessionId, run],
  );
  const changeSpeed = useCallback(
    (speed: number) =>
      run(() => controlPlayback(edgeId, sessionId, "speed", { speed })),
    [edgeId, sessionId, run],
  );
  const stop = useCallback(
    () =>
      enqueue(async () => {
        closePlaybackBoxes(sessionId);
        if (!hasStarted.current) return;
        hasStarted.current = false;
        setSession(null);
        setError(null);
        try {
          await stopPlayback(edgeId, sessionId);
        } catch (failure) {
          console.warn("[playback] stop failed:", failure);
        }
      }),
    [edgeId, sessionId, enqueue],
  );
  useEffect(() => {
    if (!isPlaying) return;
    const tick = setInterval(() => setNow(Date.now()), TICK_MS);
    const poll = setInterval(() => {
      void enqueue(async () => {
        if (!hasStarted.current) return;
        try {
          setSession(await controlPlayback(edgeId, sessionId, "status"));
        } catch {
          hasStarted.current = false;
          setSession(null);
          setError("The playback session ended.");
        }
      });
    }, STATUS_MS);
    return () => {
      clearInterval(tick);
      clearInterval(poll);
    };
  }, [isPlaying, edgeId, sessionId, enqueue]);
  useEffect(
    () => () => {
      closePlaybackBoxes(sessionId);
      if (!hasStarted.current) return;
      hasStarted.current = false;
      stopPlayback(edgeId, sessionId).catch((failure: unknown) =>
        console.warn("[playback] stop failed:", failure),
      );
    },
    [edgeId, sessionId],
  );
  const position = session
    ? isPlaying
      ? session.position +
        (Math.max(now, session.receivedAt) - session.receivedAt) * session.speed
      : session.position
    : null;
  return {
    session,
    position,
    error,
    isBusy,
    seek,
    pause,
    resume,
    changeSpeed,
    stop,
  };
};
