const ON = new Set(["1", "true", "yes", "on"]);

export const parseCameraWebFlag = (value: string | undefined) =>
  ON.has((value ?? "").trim().toLowerCase());

export const CAMERA_WEB_ENABLED = parseCameraWebFlag(
  process.env.NEXT_PUBLIC_CAMERA_WEB,
);
