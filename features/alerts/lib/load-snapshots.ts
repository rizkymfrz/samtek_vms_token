import sharp, { type JpegOptions } from "sharp";
import type { EdgeTarget } from "@/lib/api/edge-client";
import type { AlertRow } from "../types";

const CONCURRENCY = 8;
const SCENE_SIZE = { width: 480, height: 270 };
const PLATE_SIZE = { width: 480, height: 144 };
const SCENE_JPEG = { quality: 82, mozjpeg: true } as const;

const PLATE_JPEG = {
  quality: 85,
  mozjpeg: true,
  chromaSubsampling: "4:4:4",
} as const;

export type Snapshot = { scene?: string; plate?: string };
type LoadImage = (edge: EdgeTarget, path: string) => Promise<ArrayBuffer>;

const thumbnail = async (
  image: ArrayBuffer,
  size: { width: number; height: number },
  options: JpegOptions,
) => {
  const jpeg = await sharp(Buffer.from(image))
    .resize({ ...size, fit: "inside", withoutEnlargement: true })
    .jpeg(options)
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
};

export const loadSnapshots = async (
  rows: AlertRow[],
  edges: ReadonlyMap<string, EdgeTarget>,
  load: LoadImage,
) => {
  const snapshots = new Map<string, Snapshot>();
  const queue = rows.flatMap((row) => [
    ...(row.imageUrl !== null ? [{ row, part: "scene" as const }] : []),
    ...(row.plateUrl !== null ? [{ row, part: "plate" as const }] : []),
  ]);
  const work = async () => {
    for (let task = queue.shift(); task; task = queue.shift()) {
      const { row, part } = task;
      const [edgeId, eventId] = row.id.split(":");
      const edge = edges.get(edgeId);
      if (!edge) continue;
      try {
        const image = await load(
          edge,
          `/v1/alarms/${eventId}/${part === "scene" ? "image" : "plate"}`,
        );
        const data =
          part === "scene"
            ? await thumbnail(image, SCENE_SIZE, SCENE_JPEG)
            : await thumbnail(image, PLATE_SIZE, PLATE_JPEG);
        snapshots.set(row.id, { ...snapshots.get(row.id), [part]: data });
      } catch (error) {
        console.error(`[alerts export ${part}]`, row.id, error);
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, work));
  return snapshots;
};
