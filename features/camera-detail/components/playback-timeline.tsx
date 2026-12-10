"use client";
import { format } from "date-fns";
import {
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import type { RecordingRange } from "@/features/edge-status";
import { cn } from "@/lib/utils";
import {
  clipRange,
  followWindow,
  laneHeight,
  panWindow,
  ticksIn,
  tickStep,
  type TimeWindow,
  zoomWindow,
} from "../lib/recording-timeline";

const WHEEL_SENSITIVITY = 0.002;
const DRAG_THRESHOLD_PX = 3;
const EDGE_FRACTION = 0.03;
const MIN_SELECTION_MS = 1000;

const tickLabel = (time: number, dayEnd: number, step: number) =>
  time === dayEnd
    ? "24:00"
    : format(time, step < 60_000 ? "HH:mm:ss" : "HH:mm");

const labelShift = (fraction: number) =>
  fraction < EDGE_FRACTION
    ? "translate-x-0"
    : fraction > 1 - EDGE_FRACTION
      ? "-translate-x-full"
      : "-translate-x-1/2";

export type TimelineMarker = {
  id: string;
  at: number;
  label: string;
  className: string;
};

export type TimelineLane = {
  id: string;
  ranges: RecordingRange[];
};

const RangeBars = ({
  ranges,
  window,
}: {
  ranges: RecordingRange[];
  window: TimeWindow;
}) =>
  ranges.map((range) => {
    const clip = clipRange(range, window);
    return (
      clip && (
        <span
          key={range.from}
          className="absolute inset-y-0 min-w-px bg-chart-3"
          style={{ left: `${clip.left}%`, width: `${clip.width}%` }}
        />
      )
    );
  });

export const PlaybackTimeline = ({
  ranges,
  lanes,
  markers = [],
  dayStart,
  dayEnd,
  position,
  onSeek,
  selection = null,
  isSelecting = false,
  onSelect,
  onSelectEnd,
}: {
  ranges: RecordingRange[];
  lanes?: TimelineLane[];
  dayStart: number;
  dayEnd: number;
  position: number | null;
  markers?: TimelineMarker[];
  onSeek: (time: number) => void;
  selection?: TimeWindow | null;
  isSelecting?: boolean;
  onSelectEnd?: () => void;
  onSelect?: (selection: TimeWindow | null) => void;
}) => {
  const day: TimeWindow = { start: dayStart, end: dayEnd };
  const [window, setWindow] = useState(day);
  const track = useRef<HTMLButtonElement>(null);
  const drag = useRef<{
    x: number;
    window: TimeWindow;
    moved: boolean;
    anchor: number;
    end: number;
  } | null>(null);
  const latest = useRef(window);
  const previous = useRef<number | null>(null);
  const length = window.end - window.start;
  const step = tickStep(length);
  const stacked = lanes !== undefined && lanes.length > 1;
  const laneClass = laneHeight(lanes?.length ?? 0);
  const timeAt = (clientX: number) => {
    const rect = track.current?.getBoundingClientRect();
    return rect
      ? window.start + ((clientX - rect.left) / rect.width) * length
      : window.start;
  };
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const anchor = (event.clientX - rect.left) / rect.width;
      setWindow((current) =>
        zoomWindow(
          current,
          { start: dayStart, end: dayEnd },
          Math.exp(event.deltaY * WHEEL_SENSITIVITY),
          anchor,
        ),
      );
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [dayStart, dayEnd]);
  useEffect(() => {
    latest.current = window;
  }, [window]);
  useEffect(() => {
    const before = previous.current;
    previous.current = position;
    if (position === null || before === null) return;
    const { start, end } = latest.current;
    const wasInside = before >= start && before <= end;
    const isInside = position >= start && position <= end;
    if (wasInside && !isInside) {
      setWindow((current) =>
        followWindow(current, { start: dayStart, end: dayEnd }, position),
      );
    }
  }, [position, dayStart, dayEnd]);
  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    const time = timeAt(event.clientX);
    drag.current = {
      x: event.clientX,
      window,
      moved: false,
      anchor: time,
      end: time,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const start = drag.current;
    const rect = track.current?.getBoundingClientRect();
    if (!start || !rect) return;
    const dx = event.clientX - start.x;
    if (!start.moved && Math.abs(dx) < DRAG_THRESHOLD_PX) return;
    start.moved = true;
    if (isSelecting && onSelect) {
      const here = Math.min(Math.max(timeAt(event.clientX), dayStart), dayEnd);
      start.end = here;
      onSelect({
        start: Math.min(start.anchor, here),
        end: Math.max(start.anchor, here),
      });
      return;
    }
    setWindow(panWindow(start.window, day, (-dx / rect.width) * length));
  };
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    const held = drag.current;
    drag.current = null;
    if (!held?.moved) {
      onSeek(timeAt(event.clientX));
      return;
    }
    if (!isSelecting || !onSelect) return;
    if (Math.abs(held.end - held.anchor) < MIN_SELECTION_MS) onSelect(null);
    else onSelectEnd?.();
  };
  return (
    <div className="flex flex-col gap-2">
      <button
        ref={track}
        type="button"
        aria-label="Seek recording timeline"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onClick={onClick}
        className={cn(
          "relative w-full touch-none overflow-hidden border bg-muted",
          stacked ? "h-auto" : "h-8",
          isSelecting ? "cursor-crosshair" : "cursor-pointer",
        )}
      >
        {stacked ? (
          lanes.map((lane) => (
            <span
              key={lane.id}
              className={cn(
                "relative block border-b border-background last:border-b-0",
                laneClass,
              )}
            >
              <RangeBars ranges={lane.ranges} window={window} />
            </span>
          ))
        ) : (
          <RangeBars ranges={ranges} window={window} />
        )}
        {markers.map((marker) => {
          const fraction = (marker.at - window.start) / length;
          return (
            fraction >= 0 &&
            fraction <= 1 && (
              <span
                key={marker.id}
                className={cn(
                  "pointer-events-none absolute inset-y-0 w-px",
                  marker.className,
                )}
                style={{ left: `${fraction * 100}%` }}
              />
            )
          );
        })}
        {selection &&
          (() => {
            const clip = clipRange(
              { from: selection.start, to: selection.end },
              window,
            );
            return (
              clip && (
                <span
                  className="pointer-events-none absolute inset-y-0 border-x-2 border-primary bg-primary/25"
                  style={{ left: `${clip.left}%`, width: `${clip.width}%` }}
                />
              )
            );
          })()}
        {position !== null &&
          position >= window.start &&
          position <= window.end && (
            <span
              className="absolute inset-y-0 w-0.5 bg-foreground"
              style={{ left: `${((position - window.start) / length) * 100}%` }}
            />
          )}
      </button>
      <div className="relative h-4">
        {ticksIn(window, dayStart, step).map((time) => {
          const fraction = (time - window.start) / length;
          return (
            <span
              key={time}
              className={cn(
                "absolute top-0 text-xs text-muted-foreground tabular-nums",
                labelShift(fraction),
              )}
              style={{ left: `${fraction * 100}%` }}
            >
              {tickLabel(time, dayEnd, step)}
            </span>
          );
        })}
      </div>
    </div>
  );
};
