const FIRST_FRAME_MS = 8000;
const STALL_MS = 4000;
const SEAMLESS_STALL_MS = 1500;
const REMOTE_FIRST_FRAME_MS = 30_000;
const REMOTE_STALL_MS = 15_000;

export const watchLimits = (isSeamless: boolean, isRemote: boolean) => ({
  firstFrameMs: isRemote ? REMOTE_FIRST_FRAME_MS : FIRST_FRAME_MS,
  stallMs: isRemote
    ? REMOTE_STALL_MS
    : isSeamless
      ? SEAMLESS_STALL_MS
      : STALL_MS,
});
