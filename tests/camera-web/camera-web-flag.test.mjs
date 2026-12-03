import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCameraWebFlag } from "../../config/camera-web.ts";

test("the camera web page is on only for an explicit on value", () => {
  for (const value of ["1", "true", "TRUE", "yes", "on", " On "]) {
    assert.equal(parseCameraWebFlag(value), true, value);
  }
});

test("the camera web page is off when unset, empty, a placeholder or junk", () => {
  for (const value of [
    undefined,
    "",
    "0",
    "false",
    "off",
    "samtek-placeholder-camera-web",
    "enabled",
  ]) {
    assert.equal(parseCameraWebFlag(value), false, String(value));
  }
});
