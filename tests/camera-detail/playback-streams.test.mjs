import assert from "node:assert/strict";
import { test } from "node:test";
import {
  chooseStream,
  playbackStreamItems,
  playbackStreamsOf,
} from "../../features/camera-detail/lib/playback-streams.ts";

test("a camera with only a main source offers only the main stream", () => {
  assert.deepEqual(playbackStreamsOf({ sourceSub: null, sourceThird: null }), [
    "main",
  ]);
});

test("the sub and third streams are offered when their sources are set", () => {
  assert.deepEqual(
    playbackStreamsOf({ sourceSub: "rtsp://a", sourceThird: "rtsp://b" }),
    ["sub", "main", "third"],
  );
  assert.deepEqual(
    playbackStreamsOf({ sourceSub: null, sourceThird: "rtsp://b" }),
    ["main", "third"],
  );
});

test("the items carry the long stream labels", () => {
  assert.deepEqual(playbackStreamItems(["sub", "main", "third"]), [
    { value: "sub", label: "Sub stream" },
    { value: "main", label: "Main stream" },
    { value: "third", label: "Third stream" },
  ]);
});

test("a stream the camera lacks falls back to main", () => {
  assert.equal(chooseStream("third", ["sub", "main"]), "main");
  assert.equal(chooseStream("sub", ["sub", "main"]), "sub");
});
