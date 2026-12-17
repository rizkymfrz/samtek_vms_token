import assert from "node:assert/strict";
import { test } from "node:test";
import {
  draftSchema,
  toDraft,
  toPayload,
} from "../../features/email-settings/lib/edit-settings.ts";

const saved = {
  isConfigured: true,
  host: "smtp.example.com",
  port: 587,
  isSecure: false,
  username: "mailer",
  hasPassword: true,
  from: "Samtek <noreply@example.com>",
  isActive: true,
  updatedAt: "2026-12-17T00:00:00.000Z",
};

test("an unchanged form sends nothing", () => {
  assert.deepEqual(toPayload(toDraft(saved), saved), {});
});

test("only the changed fields are sent, and an empty password keeps the saved one", () => {
  const draft = { ...toDraft(saved), port: "465", isSecure: true };
  assert.deepEqual(toPayload(draft, saved), { port: 465, isSecure: true });
});

test("clearing the username removes the login", () => {
  const draft = { ...toDraft(saved), username: "" };
  assert.deepEqual(toPayload(draft, saved), { username: null });
});

test("a username needs a password unless one is stored", () => {
  const draft = { ...toDraft(saved), username: "other" };
  assert.equal(draftSchema(true).safeParse(draft).success, true);
  assert.equal(draftSchema(false).safeParse(draft).success, false);
});

test("an unset server starts as active with the default port", () => {
  const unset = {
    ...saved,
    isConfigured: false,
    host: null,
    from: null,
    username: null,
    hasPassword: false,
    isActive: false,
  };
  const draft = toDraft(unset);
  assert.equal(draft.isActive, true);
  assert.equal(draft.port, "587");
});
