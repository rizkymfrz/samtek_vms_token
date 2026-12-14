"use client";
import {
  FastForwardIcon,
  PauseIcon,
  PlayIcon,
  RewindIcon,
  SkipBackIcon,
  SkipForwardIcon,
} from "lucide-react";
import { useRef } from "react";
import { FullscreenToggle } from "@/components/shared/fullscreen-toggle";
import { Button } from "@/components/ui/button";
import { stepSpeed } from "@/features/camera-detail/lib/recording-timeline";
import { PlaybackBoxLayer, usePlaybackBoxes } from "@/features/edge-status";
import { WebrtcPlayer } from "@/features/live";
import { useFullscreen } from "@/hooks/use-fullscreen";
import { useClipSession } from "../hooks/use-clip-session";
import type { AlertClip } from "../types";

const SEEK_MS = 10_000;
const SEGMENTS = 40;

const formatElapsed = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

export const AlertClipPlayer = ({
  clip,
  analyticId,
}: {
  clip: AlertClip;
  analyticId?: string;
}) => {
  const {
    session,
    error,
    isBusy,
    elapsed,
    onFrame,
    seekBy,
    seekTo,
    pause,
    resume,
    changeSpeed,
  } = useClipSession(clip.edgeId, clip.eventId, clip.startAt);
  const boxes = usePlaybackBoxes(session?.sessionId ?? null);
  const isPlaying = session?.state === "playing";
  const isPaused = session?.state === "paused";
  const isEnded = session?.state === "ended";
  const canControl = !!session && !isEnded && !isBusy;
  const root = useRef<HTMLDivElement>(null);
  const { isFullscreen, toggle } = useFullscreen(root);
  const duration = clip.durationMs;
  const shown = Math.min(elapsed ?? 0, duration ?? Infinity);
  return (
    <div
      ref={root}
      className="flex flex-col gap-4 [&:fullscreen]:bg-background [&:fullscreen]:p-4"
    >
      <div className="relative flex aspect-video w-full [:fullscreen_&]:aspect-auto [:fullscreen_&]:min-h-0 [:fullscreen_&]:flex-1 items-center justify-center overflow-hidden border bg-sidebar text-xs text-muted-foreground">
        {error ? (
          <span role="alert" className="px-4 text-center">
            {error}
          </span>
        ) : session ? (
          <>
            <WebrtcPlayer
              relay={clip.relay}
              app={session.app}
              stream={session.stream}
              isSeamless
              isQuiet
              withAudio
              isPaused={isPaused}
              onFrame={onFrame}
              isTimed={boxes.isTimed}
              onFrameTime={boxes.onFrameTime}
            />
            <PlaybackBoxLayer objects={boxes.objects} analyticId={analyticId} />
            <div className="absolute top-2 right-2">
              <FullscreenToggle isFullscreen={isFullscreen} onToggle={toggle} />
            </div>
          </>
        ) : (
          <span>Loading alarm clip…</span>
        )}
      </div>
      {duration !== null && duration > 0 && (
        <button
          type="button"
          aria-label="Seek alarm clip"
          disabled={!canControl}
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const ratio = (event.clientX - rect.left) / rect.width;
            void seekTo(Math.min(1, Math.max(0, ratio)) * duration);
          }}
          className="group/seek relative flex h-4 w-full gap-0.5"
        >
          {Array.from({ length: SEGMENTS }, (_, segment) => (
            <span
              key={segment}
              data-played={
                segment < Math.round((shown / duration) * SEGMENTS)
                  ? ""
                  : undefined
              }
              className="h-full flex-1 rounded-[1px] bg-muted data-played:bg-primary group-disabled/seek:data-played:bg-primary-disabled"
            />
          ))}
          <span
            className="absolute -inset-y-1 w-0.5 bg-foreground group-disabled/seek:bg-foreground-disabled"
            style={{ left: `${(shown / duration) * 100}%` }}
          />
        </button>
      )}
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="icon"
          aria-label="Back 10 seconds"
          disabled={!canControl}
          onClick={() => void seekBy(-SEEK_MS)}
        >
          <SkipBackIcon />
        </Button>
        <Button
          size="icon"
          aria-label={isPlaying ? "Pause" : "Play"}
          disabled={!canControl || !(isPlaying || isPaused)}
          onClick={() => void (isPlaying ? pause() : resume())}
        >
          {isPlaying ? <PauseIcon /> : <PlayIcon />}
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Slower"
          disabled={!canControl}
          onClick={() => void changeSpeed(stepSpeed(session?.speed ?? 1, -1))}
        >
          <RewindIcon />
        </Button>
        <span className="flex size-10 items-center justify-center rounded border bg-card text-xs tabular-nums">
          {session?.speed ?? 1}x
        </span>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Faster"
          disabled={!canControl}
          onClick={() => void changeSpeed(stepSpeed(session?.speed ?? 1, 1))}
        >
          <FastForwardIcon />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Forward 10 seconds"
          disabled={!canControl}
          onClick={() => void seekBy(SEEK_MS)}
        >
          <SkipForwardIcon />
        </Button>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          {formatElapsed(shown)}
          {!!duration && ` / ${formatElapsed(duration)}`}
        </span>
      </div>
    </div>
  );
};
