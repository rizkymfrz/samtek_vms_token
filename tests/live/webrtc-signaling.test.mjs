import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  requestAnswer,
  requestIceServers,
  StreamRefusedError,
} from "../../features/live/services/webrtc-signaling.ts";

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

test("a relay that refuses the viewer is told apart from a missing stream", async () => {
  answering(401, '{"status":"error","error":"authentication error"}');
  await assert.rejects(
    requestAnswer(
      "http://edge:7500",
      "live",
      "s",
      "offer",
      new AbortController().signal,
    ),
    StreamRefusedError,
  );
  answering(404, "");
  await assert.rejects(
    requestAnswer(
      "http://edge:7500",
      "live",
      "s",
      "offer",
      new AbortController().signal,
    ),
    (error) => !(error instanceof StreamRefusedError),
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

test("the ICE servers come from the Link headers of an OPTIONS request", async () => {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return new Response(null, {
      status: 204,
      headers: { Link: '<stun:edge:3478>; rel="ice-server"' },
    });
  };
  const servers = await requestIceServers(
    "http://edge-a:7500",
    "live",
    "dev7_main",
  );
  assert.deepEqual(servers, [{ urls: "stun:edge:3478" }]);
  assert.equal(calls[0].url, "http://edge-a:7500/live/dev7_main/whep");
  assert.equal(calls[0].init.method, "OPTIONS");
  await requestIceServers("http://edge-a:7500", "live", "dev8_main");
  assert.equal(calls.length, 1);
});

test("a relay that fails or does not answer gives no ICE servers", async () => {
  globalThis.fetch = async () => new Response("no", { status: 500 });
  assert.deepEqual(
    await requestIceServers("http://edge-b:7500", "live", "s"),
    [],
  );
  globalThis.fetch = async () => {
    throw new TypeError("network");
  };
  assert.deepEqual(
    await requestIceServers("http://edge-c:7500", "live", "s"),
    [],
  );
});

test("a failed answer is not remembered", async () => {
  globalThis.fetch = async () => new Response("no", { status: 500 });
  await requestIceServers("http://edge-d:7500", "live", "s");
  globalThis.fetch = async () =>
    new Response(null, {
      status: 204,
      headers: { Link: '<stun:edge:3478>; rel="ice-server"' },
    });
  assert.deepEqual(await requestIceServers("http://edge-d:7500", "live", "s"), [
    { urls: "stun:edge:3478" },
  ]);
});
