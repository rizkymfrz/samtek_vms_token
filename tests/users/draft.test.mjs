import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emptyDraft,
  toCreatePayload,
  toDraft,
  toUpdatePayload,
  userDraftSchema,
} from "../../features/users/lib/edit-user.ts";
import {
  createUserInputSchema,
  updateUserInputSchema,
  userSchema,
} from "../../features/users/schemas/user.ts";

const valid = {
  ...emptyDraft(),
  username: "security",
  email: "security@samtek.id",
  password: "longenough",
};

const messages = (draft, editingId = null) => {
  const result = userDraftSchema([], editingId).safeParse(draft);
  return result.success ? [] : result.error.issues.map((i) => i.message);
};

test("a new user must pick a server and a role on it", () => {
  assert.deepEqual(messages(valid), [
    "Edge server is required.",
    "Edge server role is required.",
  ]);
});

test("a new user with a server and role is accepted", () => {
  assert.deepEqual(
    messages({ ...valid, serverId: "1", serverRoleId: "2" }),
    [],
  );
});

test("editing a user does not ask for a server", () => {
  assert.deepEqual(messages({ ...valid, password: "" }, "7"), []);
});

const apiUser = {
  id: "7",
  username: "security",
  email: "security@samtek.id",
  avatar: null,
  platformRoleId: null,
  isActive: true,
  createdAt: "2026-12-04T00:00:00.000Z",
};

test("a user from the API has no WhatsApp number", () => {
  assert.equal(userSchema.safeParse(apiUser).success, true);
  assert.equal("whatsapp" in userSchema.parse(apiUser), false);
});

test("the draft and the payloads carry no WhatsApp number", () => {
  assert.equal("whatsapp" in emptyDraft(), false);
  assert.equal("whatsapp" in toDraft(userSchema.parse(apiUser)), false);
  assert.equal("whatsapp" in toCreatePayload(valid), false);
  const original = userSchema.parse(apiUser);
  const changed = { ...toDraft(original), email: "new@samtek.id" };
  assert.deepEqual(toUpdatePayload(changed, original), {
    email: "new@samtek.id",
    isActive: undefined,
  });
});

test("the API refuses a WhatsApp number on a user, so the form must not send one", () => {
  assert.equal(
    updateUserInputSchema.safeParse({ whatsapp: "+628123456789" }).success,
    false,
  );
  assert.equal(
    "whatsapp" in
      createUserInputSchema.parse({
        username: "a",
        email: "a@b.id",
        password: "x",
        whatsapp: "+628123456789",
      }),
    false,
  );
});
