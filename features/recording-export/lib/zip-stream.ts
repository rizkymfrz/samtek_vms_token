import type { Readable } from "node:stream";
import { Zip, ZipPassThrough } from "fflate";

export type ZipSource = {
  name: string;
  open: () => Promise<Readable>;
};

export const zipEntryName = (
  name: string,
  taken: Set<string>,
  extension = "mp4",
) => {
  const base =
    name
      .replace(/[^\w.-]+/g, "_")
      .replace(new RegExp(`\\.${extension}$`, "i"), "") || "recording";
  let candidate = `${base}.${extension}`;
  for (let index = 2; taken.has(candidate); index += 1) {
    candidate = `${base}_${index}.${extension}`;
  }
  taken.add(candidate);
  return candidate;
};

export const zipChunks = async function* (
  sources: ZipSource[],
  extension = "mp4",
) {
  const pending: Uint8Array[] = [];
  const zip = new Zip((error, chunk) => {
    if (error) throw error;
    pending.push(chunk);
  });
  const drain = () => pending.splice(0, pending.length);
  const taken = new Set<string>();
  for (const source of sources) {
    const entry = new ZipPassThrough(
      zipEntryName(source.name, taken, extension),
    );
    zip.add(entry);
    const stream = await source.open();
    try {
      for await (const chunk of stream) {
        entry.push(chunk as Uint8Array);
        yield* drain();
      }
    } finally {
      stream.destroy();
    }
    entry.push(new Uint8Array(0), true);
    yield* drain();
  }
  zip.end();
  yield* drain();
};
