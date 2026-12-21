import assert from "node:assert/strict";
import { test } from "node:test";
import { buildRows } from "../../features/storage/lib/disk-rows.ts";
import {
  accessLabel,
  canPrepare,
  diskStatus,
} from "../../features/storage/lib/disk-status.ts";
import {
  diskDraftSchema,
  hasChanges,
  newDraft,
  toCreatePayload,
  toUpdatePayload,
} from "../../features/storage/lib/edit-disk.ts";
import {
  ALL,
  countByServer,
  DEFAULT_FILTERS,
  filterDisks,
  isFiltered,
  targetServer,
} from "../../features/storage/lib/filter-disks.ts";

const plugged = (patch = {}) => ({
  device: "sdb1",
  uuid: "401C12DB1C12CC32",
  label: "HDD",
  filesystem: "ntfs",
  isMounted: true,
  mount: "/media/hdd",
  isPrepared: false,
  isUsable: true,
  problem: null,
  totalBytes: 2000,
  freeBytes: 1000,
  ...patch,
});

const allowed = (patch = {}) => ({
  id: "7",
  edgeServerId: "1",
  uuid: "401c12db1c12cc32",
  name: "Work disk",
  isEnabled: true,
  applyStatus: null,
  applyError: null,
  createdAt: "2026-12-21T00:00:00.000Z",
  ...patch,
});

const server = (patch = {}) => ({
  id: "1",
  name: "Edge one",
  report: null,
  disks: [],
  plugged: [],
  edge: "ok",
  ...patch,
});

test("a plugged disk and its allowed record share one row, matched without case", () => {
  const rows = buildRows([
    server({ plugged: [plugged()], disks: [allowed()] }),
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, "Work disk");
  assert.equal(rows[0].allowed?.id, "7");
  assert.equal(rows[0].plugged?.device, "sdb1");
});

test("an allowed disk that is not plugged still gets a row", () => {
  const rows = buildRows([server({ disks: [allowed()] })]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].plugged, null);
  assert.equal(diskStatus(rows[0]).label, "Not connected");
});

test("the disk that holds the data is hidden until it is allowed", () => {
  const root = plugged({ uuid: "root", problem: "same_disk_as_data" });
  assert.equal(buildRows([server({ plugged: [root] })]).length, 0);
  const rows = buildRows([
    server({ plugged: [root], disks: [allowed({ uuid: "root" })] }),
  ]);
  assert.equal(rows.length, 1);
});

test("disk status follows mount, problem and marker", () => {
  const row = (patch) => ({ plugged: plugged(patch), allowed: null });
  assert.equal(diskStatus(row({ isMounted: false })).label, "Not mounted");
  assert.equal(
    diskStatus(row({ problem: "not_writable" })).label,
    "Not writable",
  );
  assert.equal(diskStatus(row({ isUsable: false })).label, "Unavailable");
  assert.equal(diskStatus(row({})).label, "Not prepared");
  assert.equal(diskStatus(row({ isPrepared: true })).tone, "live");
});

test("only a mounted, usable and unmarked disk can be prepared", () => {
  const row = (patch) => ({ plugged: plugged(patch) });
  assert.equal(canPrepare(row({})), true);
  assert.equal(canPrepare(row({ isPrepared: true })), false);
  assert.equal(canPrepare(row({ isMounted: false, mount: null })), false);
  assert.equal(canPrepare({ plugged: null }), false);
});

test("access reads the allowed record", () => {
  assert.equal(accessLabel({ allowed: null }), "Not allowed");
  assert.equal(accessLabel({ allowed: allowed() }), "Allowed");
  assert.equal(
    accessLabel({ allowed: allowed({ isEnabled: false }) }),
    "Disabled",
  );
});

test("filters narrow the rows and the counts ignore the server filter", () => {
  const rows = buildRows([
    server({ plugged: [plugged()], disks: [allowed()] }),
    server({
      id: "2",
      name: "Edge two",
      plugged: [plugged({ uuid: "AAAA", device: "sdc1", label: "USB" })],
    }),
  ]);
  const ids = (filters) =>
    filterDisks(rows, { ...DEFAULT_FILTERS, ...filters }).map(
      (r) => r.serverId,
    );
  assert.deepEqual(ids({}), ["1", "2"]);
  assert.deepEqual(ids({ access: "not-allowed" }), ["2"]);
  assert.deepEqual(ids({ access: "allowed" }), ["1"]);
  assert.deepEqual(ids({ query: " sdc1 " }), ["2"]);
  assert.deepEqual(ids({ server: "1" }), ["1"]);
  assert.deepEqual(countByServer(rows, { ...DEFAULT_FILTERS, server: "1" }), {
    1: 1,
    2: 1,
  });
  assert.equal(isFiltered(DEFAULT_FILTERS), false);
  assert.equal(isFiltered({ ...DEFAULT_FILTERS, server: "1" }), true);
});

test("Back up now targets the selected or the only edge server", () => {
  const one = [server()];
  const two = [server(), server({ id: "2" })];
  assert.equal(targetServer(one, ALL)?.id, "1");
  assert.equal(targetServer(two, ALL), null);
  assert.equal(targetServer(two, "2")?.id, "2");
});

test("the draft rejects a disk name longer than 64 characters", () => {
  const draft = { uuid: "ab-12", name: "x".repeat(64), isEnabled: true };
  assert.equal(diskDraftSchema.safeParse(draft).success, true);
  assert.equal(
    diskDraftSchema.safeParse({ ...draft, name: "x".repeat(65) }).success,
    false,
  );
});

test("payloads send only what changed", () => {
  assert.deepEqual(toCreatePayload(newDraft("ab-12", " ")), {
    uuid: "ab-12",
    name: undefined,
    isEnabled: true,
  });
  assert.equal(toCreatePayload(newDraft("ab-12", "HDD")).name, "HDD");
  assert.equal(
    toCreatePayload(newDraft("ab-12", "x".repeat(70))).name.length,
    64,
  );
  const original = allowed();
  const same = {
    uuid: original.uuid,
    name: "Work disk",
    isEnabled: true,
  };
  assert.equal(hasChanges(toUpdatePayload(same, original)), false);
  assert.deepEqual(
    toUpdatePayload({ ...same, name: "", isEnabled: false }, original),
    {
      name: null,
      isEnabled: false,
    },
  );
});

test("disk usage reports used space and skips disks without capacity", async () => {
  const { diskTotals, diskUsage } =
    await import("../../features/storage/lib/disk-usage.ts");
  const row = (patch) => ({
    key: "a",
    serverId: "s",
    serverName: "S",
    uuid: null,
    name: "A",
    device: "sdb1",
    filesystem: "ext4",
    totalBytes: 1000,
    freeBytes: 250,
    allowed: null,
    plugged: null,
    ...patch,
  });
  const full = diskUsage(row({}));
  assert.equal(full.usedBytes, 750);
  assert.equal(full.percent, 75);
  const missing = diskUsage(row({ totalBytes: null, freeBytes: null }));
  assert.equal(missing.percent, null);
  const totals = diskTotals([full, missing]);
  assert.deepEqual(
    [totals.connected, totals.used, totals.total, totals.percent],
    [1, 750, 1000, 75],
  );
});
