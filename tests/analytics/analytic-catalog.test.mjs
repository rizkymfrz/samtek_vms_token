import assert from "node:assert/strict";
import test from "node:test";
import {
  analyticLabel,
  buildCatalog,
  isAlertAnalytic,
} from "../../features/analytic-catalog/lib/catalog.ts";

const entry = (id, group, extra = {}) => ({
  id,
  label: `Label ${id}`,
  group: { slug: group, title: null, description: `About ${group}` },
  severity: "info",
  recognizer: null,
  has_stats: false,
  ...extra,
});

test("analytics of one group share it and join their recognizers", () => {
  const catalog = buildCatalog([
    [
      entry("plate", "plates", { recognizer: "plate" }),
      entry("vehicle_plate", "plates", { recognizer: "vehicle_plate" }),
      entry("cat", "cat"),
    ],
  ]);
  assert.deepEqual(
    catalog.groups.map((group) => group.slug),
    ["plates", "cat"],
  );
  assert.deepEqual(catalog.groups[0].analyticIds, ["plate", "vehicle_plate"]);
  assert.equal(catalog.groups[0].recognizer, "plate,vehicle_plate");
  assert.equal(catalog.groups[1].recognizer, null);
});

test("a group takes the title of its edge, else the first label", () => {
  const catalog = buildCatalog([
    [
      {
        ...entry("a", "ppe"),
        group: { slug: "ppe", title: "PPE", description: "" },
      },
      entry("b", "solo"),
    ],
  ]);
  assert.equal(catalog.groups[0].title, "PPE");
  assert.equal(catalog.groups[1].title, "Label b");
});

test("edges merge by id and an analytic only one edge knows is kept", () => {
  const catalog = buildCatalog([
    [entry("a", "g1"), entry("b", "g2")],
    [entry("a", "g1"), entry("c", "g3", { has_stats: true })],
  ]);
  assert.deepEqual(
    catalog.analytics.map((analytic) => analytic.id),
    ["a", "b", "c"],
  );
  assert.equal(catalog.groups[2].hasStats, true);
});

test("severity and unknown ids resolve through the catalog", () => {
  const catalog = buildCatalog([
    [entry("fire", "fire", { severity: "alert" }), entry("pose", "pose")],
  ]);
  assert.equal(isAlertAnalytic(catalog, "fire"), true);
  assert.equal(isAlertAnalytic(catalog, "pose"), false);
  assert.equal(isAlertAnalytic(catalog, null), false);
  assert.equal(analyticLabel(catalog, "fire"), "Label fire");
  assert.equal(analyticLabel(catalog, "new_thing"), "New thing");
});
