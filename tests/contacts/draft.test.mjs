import assert from "node:assert/strict";
import { test } from "node:test";
import {
  channelPlan,
  contactDraftSchema,
  emptyDraft,
  normalizeAddress,
  toDraft,
  toUpdatePayload,
} from "../../features/contacts/lib/edit-contact.ts";

const contact = {
  id: "1",
  name: "Security post",
  userId: null,
  isActive: true,
  createdAt: "2026-12-04T00:00:00.000Z",
  channels: [
    {
      id: "10",
      contactId: "1",
      channel: "whatsapp",
      address: "628123456789",
      isActive: true,
      verifiedAt: null,
    },
    {
      id: "11",
      contactId: "1",
      channel: "email",
      address: "pos@samtek.id",
      isActive: true,
      verifiedAt: null,
    },
  ],
};

const issues = (draft) => {
  const result = contactDraftSchema.safeParse(draft);
  return result.success
    ? []
    : result.error.issues.map((issue) => [issue.path.join("."), issue.message]);
};

test("a WhatsApp number becomes digits with a country code", () => {
  assert.equal(
    normalizeAddress("whatsapp", "+62 812-3456-789"),
    "628123456789",
  );
  assert.equal(normalizeAddress("whatsapp", "0812 3456 789"), "628123456789");
  assert.equal(normalizeAddress("whatsapp", "12345"), null);
});

test("Telegram needs a numeric chat ID and email is lower case", () => {
  assert.equal(
    normalizeAddress("telegram", "-1001234567890"),
    "-1001234567890",
  );
  assert.equal(normalizeAddress("telegram", "@pos_satpam"), null);
  assert.equal(normalizeAddress("email", " Pos@Samtek.ID "), "pos@samtek.id");
  assert.equal(normalizeAddress("email", "not-an-email"), null);
});

test("a draft needs a name and a valid address for every channel", () => {
  const draft = {
    ...emptyDraft(),
    channels: [
      { id: null, channel: "telegram", address: "@pos", isActive: true },
    ],
  };
  assert.deepEqual(issues(draft), [
    ["name", "Contact name is required."],
    ["channels.0.address", "Enter the numeric chat ID, not a username."],
  ]);
});

test("the same address cannot be listed twice, and 10 channels is the limit", () => {
  const row = { id: null, channel: "email", address: "a@b.id", isActive: true };
  const dup = {
    ...emptyDraft(),
    name: "Pos",
    channels: [row, { ...row, address: "A@B.id" }],
  };
  assert.deepEqual(issues(dup), [
    ["channels.1.address", "This address is already listed."],
  ]);
  const many = {
    ...emptyDraft(),
    name: "Pos",
    channels: Array.from({ length: 11 }, (_, i) => ({
      ...row,
      address: `a${i}@b.id`,
    })),
  };
  assert.equal(issues(many)[0][0], "channels");
});

test("saving sends only what changed", () => {
  const draft = toDraft(contact);
  assert.deepEqual(toUpdatePayload(draft, contact), {
    name: undefined,
    userId: undefined,
    isActive: undefined,
  });
  assert.deepEqual(
    toUpdatePayload({ ...draft, userId: "7", isActive: false }, contact),
    { name: undefined, userId: "7", isActive: false },
  );
  assert.equal(
    toUpdatePayload({ ...draft, userId: null }, { ...contact, userId: "7" })
      .userId,
    null,
  );
});

test("the channel plan removes, changes and adds the right rows", () => {
  const draft = toDraft(contact);
  draft.channels = [
    { ...draft.channels[0], address: "0812 3456 780", isActive: false },
    { id: null, channel: "telegram", address: "-100", isActive: true },
  ];
  const plan = channelPlan(draft, contact);
  assert.deepEqual(
    plan.remove.map((channel) => channel.id),
    ["11"],
  );
  assert.deepEqual(plan.change, [
    { id: "10", patch: { address: "628123456780", isActive: false } },
  ]);
  assert.equal(plan.add.length, 1);
  assert.deepEqual(channelPlan(toDraft(contact), contact).change, []);
});
