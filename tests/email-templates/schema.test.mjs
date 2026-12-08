import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createTemplateInputSchema,
  defaultResponseSchema,
  previewInputSchema,
  templateSchema,
  updateTemplateInputSchema,
} from "../../features/email-templates/schemas/template.ts";

const base = {
  subjectTemplate: "Alarm {{title}}",
  bodyHtml: "<p>{{title}}</p>",
};

test("the API record reads BIGINT ids as strings and keeps a null kind", () => {
  const record = templateSchema.parse({
    id: 7,
    analyticId: "speed_violation",
    kind: null,
    ...base,
    isActive: true,
    createdAt: "2026-12-08T00:00:00.000Z",
    updatedAt: null,
  });
  assert.equal(record.id, "7");
  assert.equal(record.kind, null);
});

test("create takes slugs and rejects unknown fields", () => {
  assert.ok(
    createTemplateInputSchema.safeParse({ analyticId: "area_dwell", ...base })
      .success,
  );
  assert.equal(
    createTemplateInputSchema.safeParse({ analyticId: "Area Dwell", ...base })
      .success,
    false,
  );
  assert.equal(
    createTemplateInputSchema.safeParse({
      analyticId: "area_dwell",
      ...base,
      extra: 1,
    }).success,
    false,
  );
});

test("update refuses analyticId, kind, null and an empty patch", () => {
  assert.ok(updateTemplateInputSchema.safeParse({ isActive: false }).success);
  for (const patch of [
    {},
    { analyticId: "area_dwell" },
    { kind: "x" },
    { bodyHtml: null },
  ]) {
    assert.equal(updateTemplateInputSchema.safeParse(patch).success, false);
  }
});

test("preview takes scalar detail only", () => {
  assert.ok(
    previewInputSchema.safeParse({
      ...base,
      detail: { stay_seconds: 34, plate_number: "B1234CD" },
    }).success,
  );
  assert.equal(
    previewInputSchema.safeParse({ ...base, detail: { a: { b: 1 } } }).success,
    false,
  );
});

test("the default template answer carries a subject and a body", () => {
  assert.ok(
    defaultResponseSchema.safeParse({
      data: { subjectTemplate: "Alarm {{risk}}", bodyHtml: "<!doctype html>" },
    }).success,
  );
  assert.equal(
    defaultResponseSchema.safeParse({ data: { subjectTemplate: "x" } }).success,
    false,
  );
});
