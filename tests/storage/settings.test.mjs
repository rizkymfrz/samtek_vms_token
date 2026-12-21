import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_SETTINGS,
  settingsDraftSchema,
  toSettingsDraft,
  toSettingsPayload,
} from "../../features/storage/lib/edit-settings.ts";
import {
  backupReportSchema,
  updateSettingsInputSchema,
} from "../../features/storage/schemas/storage.ts";

test("the draft of the defaults is valid and changes nothing", () => {
  const draft = toSettingsDraft(DEFAULT_SETTINGS);
  assert.equal(settingsDraftSchema.safeParse(draft).success, true);
  const payload = toSettingsPayload(draft, DEFAULT_SETTINGS);
  assert.deepEqual(Object.values(payload), [
    undefined,
    undefined,
    undefined,
    undefined,
  ]);
});

test("only the changed settings are sent", () => {
  const draft = {
    ...toSettingsDraft(DEFAULT_SETTINGS),
    schedule: "23:30",
    retentionDays: "30",
  };
  assert.deepEqual(toSettingsPayload(draft, DEFAULT_SETTINGS), {
    schedule: "23:30",
    isKeepMounted: undefined,
    retentionDays: 30,
    reserveMb: undefined,
  });
});

test("the draft rejects values the API rejects", () => {
  const base = toSettingsDraft(DEFAULT_SETTINGS);
  for (const patch of [
    { retentionDays: "3651" },
    { retentionDays: "-1" },
    { retentionDays: "1.5" },
    { reserveMb: "10485761" },
    { reserveMb: "" },
    { schedule: "24:00" },
  ]) {
    assert.equal(
      settingsDraftSchema.safeParse({ ...base, ...patch }).success,
      false,
      JSON.stringify(patch),
    );
  }
});

test("the update payload refuses fields the API does not know", () => {
  assert.equal(
    updateSettingsInputSchema.safeParse({ extra: 1 }).success,
    false,
  );
  assert.equal(
    updateSettingsInputSchema.safeParse({ schedule: "02:00" }).success,
    true,
  );
});

test("a report without valid settings still parses", () => {
  const report = {
    state: "idle",
    reason: null,
    disk: null,
    lastSuccessAt: null,
    nextRunAt: null,
    copiedFiles: 0,
    copiedBytes: 0,
    skippedCount: 0,
    reportedAt: "2026-12-21T10:00:00.000Z",
  };
  assert.equal(backupReportSchema.parse(report).settings, null);
  const settings = {
    schedule: "02:00",
    isKeepMounted: true,
    retentionDays: 7,
    reserveMb: 512,
  };
  assert.deepEqual(
    backupReportSchema.parse({ ...report, settings }).settings,
    settings,
  );
});

test("the files already on the disk are optional and default to null", () => {
  const report = {
    state: "idle",
    reason: null,
    disk: null,
    lastSuccessAt: null,
    nextRunAt: null,
    copiedFiles: 1,
    copiedBytes: 52,
    skippedCount: 0,
    reportedAt: "2026-12-21T10:00:00.000Z",
  };
  const old = backupReportSchema.parse(report);
  assert.deepEqual([old.presentFiles, old.presentBytes], [null, null]);
  const current = backupReportSchema.parse({
    ...report,
    presentFiles: 40,
    presentBytes: 9000,
  });
  assert.deepEqual([current.presentFiles, current.presentBytes], [40, 9000]);
});
