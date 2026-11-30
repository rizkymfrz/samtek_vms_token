import assert from "node:assert/strict";
import { test } from "node:test";
import {
  paramError,
  paramLabel,
} from "../../features/camera-detail/lib/edit-analytic-params.ts";
import { toDescriptors } from "../../features/edge-status/lib/analytic-catalog.ts";
import { perimetersSchema } from "../../lib/api/perimeters.ts";

const area = {
  name: "Door",
  polygon: [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
  ],
};

test("an area no longer carries a stay limit", () => {
  const parsed = perimetersSchema.parse({
    areas: [{ ...area, max_stay_seconds: 30 }],
    lines: [],
  });
  assert.equal("max_stay_seconds" in parsed.areas[0], false);
});

test("the stay limit is off by default and bounded", () => {
  const [descriptor] = toDescriptors([
    {
      id: "people_counting_dwelling",
      name: "People counting and dwelling",
      params_schema: {
        properties: {
          max_stay_seconds: {
            type: "integer",
            minimum: 0,
            maximum: 1_000_000_000,
            default: 0,
          },
        },
      },
    },
  ]);
  const spec = descriptor.params[0];
  assert.equal(spec.kind, "integer");
  assert.equal(spec.fallback, 0);
  assert.equal(paramError(spec, 0), null);
  assert.equal(paramError(spec, 1_000_000_000), null);
  assert.equal(paramError(spec, -1), "At least 0.");
  assert.equal(paramError(spec, 1_000_000_001), "At most 1000000000.");
  assert.equal(paramError(spec, 1.5), "Use a whole number.");
});

test("a param is labelled by its announced title", () => {
  assert.equal(
    paramLabel({ key: "max_stay_seconds", title: "Maximum stay" }),
    "Maximum stay",
  );
});

test("a param without a title is labelled from its key", () => {
  assert.equal(paramLabel({ key: "max_people", title: null }), "Max people");
});
