import assert from "node:assert/strict";
import { test } from "node:test";
import { viewingBlockedMessage } from "../../features/license/lib/viewing.ts";

const license = (patch = {}) => ({
  trusted: true,
  reason: "trusted",
  limited: true,
  term: "fixed",
  licenseVersion: 2,
  lastAttestationAt: null,
  offlineUntil: null,
  features: [],
  heldDevices: [],
  reportedAt: "2026-12-17T00:00:00.000Z",
  ...patch,
});

test("a valid license, no report or an unknown server blocks nothing", () => {
  assert.equal(viewingBlockedMessage(license()), null);
  assert.equal(viewingBlockedMessage(null), null);
  assert.equal(viewingBlockedMessage(undefined, "Plant 7"), null);
});

test("an untrusted license names its reason on the edge server page", () => {
  assert.equal(
    viewingBlockedMessage(
      license({ trusted: false, reason: "window_expired" }),
    ),
    "Live view is blocked because the license on this edge server is not valid (offline period expired).",
  );
});

test("an untrusted license names the server on the live page", () => {
  assert.equal(
    viewingBlockedMessage(
      license({ trusted: false, reason: "no_license" }),
      "Plant 7",
    ),
    "Live view on Plant 7 is blocked because the license is not valid (no license).",
  );
});
