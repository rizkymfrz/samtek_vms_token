import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ALL,
  countByServer,
  DEFAULT_FILTERS,
  filterNvrs,
  isFiltered,
} from "../../features/nvrs/lib/filter-nvrs.ts";

const nvr = (id, edgeServerId, name, isEnabled, host = "192.168.77.6") => ({
  id,
  edgeServerId,
  name,
  isEnabled,
  host,
  port: 80,
});

const nvrs = [
  nvr("1", "1", "NVR Gudang", true),
  nvr("2", "1", "NVR Kantor", false, "192.168.77.7"),
  nvr("3", "2", "NVR Pabrik", true, "10.0.0.5"),
];

const ids = (filters) =>
  filterNvrs(nvrs, { ...DEFAULT_FILTERS, ...filters }).map((item) => item.id);

test("no filter keeps every NVR", () => {
  assert.deepEqual(ids({}), ["1", "2", "3"]);
  assert.equal(isFiltered(DEFAULT_FILTERS), false);
});

test("the search matches the name or the address", () => {
  assert.deepEqual(ids({ query: " gudang " }), ["1"]);
  assert.deepEqual(ids({ query: "10.0.0.5:80" }), ["3"]);
});

test("status and edge server narrow the list", () => {
  assert.deepEqual(ids({ status: "disabled" }), ["2"]);
  assert.deepEqual(ids({ status: "enabled" }), ["1", "3"]);
  assert.deepEqual(ids({ server: "1" }), ["1", "2"]);
  assert.equal(isFiltered({ ...DEFAULT_FILTERS, server: "1" }), true);
});

test("the counts per edge server ignore the chosen server", () => {
  assert.deepEqual(countByServer(nvrs, { ...DEFAULT_FILTERS, server: "2" }), {
    1: 2,
    2: 1,
  });
  assert.deepEqual(
    countByServer(nvrs, { ...DEFAULT_FILTERS, status: "enabled" }),
    { 1: 1, 2: 1 },
  );
  assert.equal(ALL, "all");
});
