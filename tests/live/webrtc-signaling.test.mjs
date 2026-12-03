import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { requestAnswer } from "../../features/live/services/webrtc-signaling.ts";

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

const answering = (status, body) => {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return new Response(body, { status });
  };
  return calls;
};

test("the offer is posted as SDP to the WHEP address of the stream", async () => {
  const calls = answering(201, "v=0\r\nanswer");
  const sdp = await requestAnswer(
    "http://edge:7500",
    "live",
    "dev7_main",
    "v=0\r\noffer",
    new AbortController().signal,
  );
  assert.equal(sdp, "v=0\r\nanswer");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "http://edge:7500/live/dev7_main/whep");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers["Content-Type"], "application/sdp");
  assert.equal(calls[0].init.body, "v=0\r\noffer");
});

test("a playback session uses the playback app", async () => {
  const calls = answering(201, "answer");
  await requestAnswer(
    "http://edge:7500",
    "playback",
    "dash-1",
    "offer",
    new AbortController().signal,
  );
  assert.equal(calls[0].url, "http://edge:7500/playback/dash-1/whep");
});

test("names are escaped in the path", async () => {
  const calls = answering(201, "answer");
  await requestAnswer(
    "http://edge:7500",
    "live",
    "a b/c",
    "offer",
    new AbortController().signal,
  );
  assert.equal(calls[0].url, "http://edge:7500/live/a%20b%2Fc/whep");
});

test("a stream the relay does not have is reported as unavailable", async () => {
  answering(404, '{"error":"no stream is available on path"}');
  await assert.rejects(
    requestAnswer(
      "http://edge:7500",
      "live",
      "gone",
      "offer",
      new AbortController().signal,
    ),
    /stream not available/,
  );
});

test("only a 201 with an answer counts", async () => {
  for (const [status, body] of [
    [200, "answer"],
    [400, "bad offer"],
    [500, ""],
    [201, ""],
  ]) {
    answering(status, body);
    await assert.rejects(
      requestAnswer(
        "http://edge:7500",
        "live",
        "s",
        "offer",
        new AbortController().signal,
      ),
      /stream not available/,
    );
  }
});

test("an abort stops the request", async () => {
  const controller = new AbortController();
  globalThis.fetch = (_url, init) =>
    new Promise((_resolve, reject) => {
      init.signal.addEventListener("abort", () => reject(init.signal.reason));
    });
  const pending = requestAnswer(
    "http://edge:7500",
    "live",
    "s",
    "offer",
    controller.signal,
  );
  controller.abort(new Error("closed"));
  await assert.rejects(pending, /closed/);
});
