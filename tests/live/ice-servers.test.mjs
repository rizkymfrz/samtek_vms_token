import assert from "node:assert/strict";
import { test } from "node:test";
import { parseIceServers } from "../../features/live/lib/ice-servers.ts";

test("the Link headers of the relay become ICE servers", () => {
  const header =
    '<stun:edge:3478>; rel="ice-server", <turn:edge:3478>; rel="ice-server"; username="u"; credential="p"; credential-type="password"';
  assert.deepEqual(parseIceServers(header), [
    { urls: "stun:edge:3478" },
    { urls: "turn:edge:3478", username: "u", credential: "p" },
  ]);
});

test("a password with a comma stays whole", () => {
  const header =
    '<turn:edge:3478>; rel="ice-server"; username="u"; credential="a,b"';
  assert.equal(parseIceServers(header)[0].credential, "a,b");
});

test("links that are not ICE servers are ignored", () => {
  assert.deepEqual(parseIceServers('<http://x/y>; rel="next"'), []);
  assert.deepEqual(parseIceServers(null), []);
  assert.deepEqual(parseIceServers(""), []);
});
