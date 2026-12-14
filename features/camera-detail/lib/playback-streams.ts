import type { RecordingStream } from "@/features/edge-status";

const STREAM_LABELS: Record<RecordingStream, string> = {
  sub: "Sub stream",
  main: "Main stream",
  third: "Third stream",
};

export const playbackStreamsOf = (source: {
  sourceSub: string | null;
  sourceThird: string | null;
}): RecordingStream[] => [
  ...(source.sourceSub !== null ? (["sub"] as const) : []),
  "main",
  ...(source.sourceThird !== null ? (["third"] as const) : []),
];

export const playbackStreamItems = (streams: RecordingStream[]) =>
  streams.map((stream) => ({ value: stream, label: STREAM_LABELS[stream] }));

export const chooseStream = (
  preferred: RecordingStream,
  streams: RecordingStream[],
): RecordingStream => (streams.includes(preferred) ? preferred : "main");
