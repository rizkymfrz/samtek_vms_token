import assert from "node:assert/strict";
import { test } from "node:test";
import {
  detailLines,
  kindLabel,
  operationLabel,
} from "../../features/camera-events/lib/event-labels.ts";

test("a known kind has a label and an unknown kind is sentence case", () => {
  assert.equal(kindLabel("video_source_motion_alarm"), "Motion");
  assert.equal(kindLabel("rule_engine_line_detector_crossed"), "Line crossed");
  assert.equal(
    kindLabel("user_alarm_illegal_login"),
    "User alarm illegal login",
  );
});

test("an operation has a label", () => {
  assert.equal(operationLabel("changed"), "Changed");
  assert.equal(operationLabel("initialized"), "Initial state");
  assert.equal(operationLabel("odd_one"), "Odd one");
});

test("details split the ONVIF names into words", () => {
  assert.deepEqual(detailLines({ IsMotion: "true", RuleName: "Gate" }), [
    "Is motion: true",
    "Rule name: Gate",
  ]);
  assert.deepEqual(detailLines({}), []);
});
