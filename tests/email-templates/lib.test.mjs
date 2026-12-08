import assert from "node:assert/strict";
import { test } from "node:test";
import {
  hasChanges,
  splitTemplateError,
  toUpdatePayload,
} from "../../features/email-templates/lib/edit-template.ts";
import {
  detailFieldsFor,
  insertAt,
  previewDetail,
} from "../../features/email-templates/lib/placeholders.ts";

const original = {
  id: "1",
  analyticId: "area_dwell",
  kind: null,
  subjectTemplate: "Alarm",
  bodyHtml: "<p>x</p>",
  isActive: true,
  createdAt: "2026-12-08T00:00:00.000Z",
  updatedAt: null,
};

const draft = {
  analyticId: "area_dwell",
  kind: null,
  subjectTemplate: "Alarm ",
  bodyHtml: "<p>x</p>",
  isActive: false,
};

test("an update sends only what changed, never null", () => {
  const patch = toUpdatePayload(draft, original);
  assert.deepEqual(patch, {
    subjectTemplate: undefined,
    bodyHtml: undefined,
    isActive: false,
  });
  assert.ok(hasChanges(patch));
  assert.equal(
    hasChanges(toUpdatePayload({ ...draft, isActive: true }, original)),
    false,
  );
});

test("API errors go to the field named by their prefix", () => {
  assert.deepEqual(splitTemplateError("Subject: unclosed tag"), {
    field: "subject",
    text: "unclosed tag",
  });
  assert.deepEqual(splitTemplateError("Body: script tags are not allowed"), {
    field: "body",
    text: "script tags are not allowed",
  });
  assert.deepEqual(splitTemplateError("A template already exists"), {
    field: null,
    text: "A template already exists",
  });
});

test("the preview detail carries the flat fields the template uses", () => {
  const fields = [
    { name: "count", type: "integer" },
    { name: "seen", type: "boolean" },
  ];
  assert.deepEqual(
    previewDetail(
      fields,
      "Plat {{detail.plate_number}} {{detail.count}}",
      "{{#if detail.seen}}x{{/if}}{{detail.zone}}",
    ),
    { plate_number: "B1234CD", count: 1, seen: true, zone: "sample" },
  );
  assert.equal(previewDetail([], "{{title}}", "<p>{{camera}}</p>"), undefined);
});

test("detail fields come from the chosen kind, built-ins included", () => {
  const announced = [
    {
      kind: "ppe_missing",
      fields: [{ name: "missing_items", type: "string" }],
    },
    { kind: "helmet", fields: [{ name: "count", type: "integer" }] },
  ];
  const names = (kind) =>
    detailFieldsFor(announced, kind).map((field) => field.name);
  assert.deepEqual(names("helmet"), ["count"]);
  assert.deepEqual(names("area_dwell"), ["stay_seconds"]);
  assert.deepEqual(names(null), [
    "stay_seconds",
    "direction",
    "missing_items",
    "count",
  ]);
});

test("a snippet replaces the selection and moves the cursor after it", () => {
  assert.deepEqual(insertAt("Hello world", "{{title}}", 6, 11), {
    text: "Hello {{title}}",
    cursor: 15,
  });
});

test("a block chip leaves the cursor between its tags", () => {
  const { text, cursor } = insertAt(
    "<p></p>",
    "{{#if isHighRisk}}{{/if}}",
    3,
    3,
    7,
  );
  assert.equal(text, "<p>{{#if isHighRisk}}{{/if}}</p>");
  assert.equal(text.slice(cursor, cursor + 7), "{{/if}}");
});
