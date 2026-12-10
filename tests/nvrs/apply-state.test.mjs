import assert from "node:assert/strict";
import { test } from "node:test";
import { applyState } from "../../features/nvrs/lib/apply-state.ts";

test("an NVR without a reported result is pending", () => {
  assert.equal(applyState({ applyStatus: null }), "pending");
  assert.equal(applyState({ applyStatus: "applied" }), "applied");
  assert.equal(applyState({ applyStatus: "rejected" }), "rejected");
});
