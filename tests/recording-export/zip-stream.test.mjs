import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { test } from "node:test";
import { unzipSync } from "fflate";
import {
  zipChunks,
  zipEntryName,
} from "../../features/recording-export/lib/zip-stream.ts";

const collect = async (sources) => {
  const parts = [];
  for await (const chunk of zipChunks(sources)) parts.push(chunk);
  return Buffer.concat(parts);
};

const source = (name, text, pieces = 3) => ({
  name,
  open: async () => {
    const bytes = Buffer.from(text);
    const size = Math.ceil(bytes.length / pieces);
    return Readable.from(
      Array.from({ length: pieces }, (_, index) =>
        bytes.subarray(index * size, (index + 1) * size),
      ),
    );
  },
});

test("zipChunks streams every source into one readable zip", async () => {
  const zip = await collect([
    source("Gate_main_2026.mp4", "first recording bytes"),
    source("Lobby_main_2026.mp4", "second one"),
  ]);
  const files = unzipSync(new Uint8Array(zip));
  assert.deepEqual(Object.keys(files).sort(), [
    "Gate_main_2026.mp4",
    "Lobby_main_2026.mp4",
  ]);
  assert.equal(
    Buffer.from(files["Gate_main_2026.mp4"]).toString(),
    "first recording bytes",
  );
  assert.equal(
    Buffer.from(files["Lobby_main_2026.mp4"]).toString(),
    "second one",
  );
});

test("zipEntryName cleans names and keeps them unique", () => {
  const taken = new Set();
  assert.equal(zipEntryName("Cam 1/gate.mp4", taken), "Cam_1_gate.mp4");
  assert.equal(zipEntryName("Cam 1/gate.mp4", taken), "Cam_1_gate_2.mp4");
  assert.equal(zipEntryName("///", taken), "_.mp4");
});
