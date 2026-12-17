import assert from "node:assert/strict";
import { test } from "node:test";
import { documentedKindLabels, scan } from "../../scripts/check-ui-text.mjs";

const rules = (source, file = "features/a/a.tsx") =>
  scan(new Map([[file, source]])).map((item) => `${item.level}:${item.rule}`);

const cases = [
  ["three dots", "<p>Loading...</p>;", ["error:4.22"]],
  ["ellipsis character", "<p>Loading…</p>;", []],
  ["spread is not text", "<Input {...props} />;", []],
  ["ampersand", "<CardTitle>Fire & smoke</CardTitle>;", ["error:4.11"]],
  ["ampersand in a url attribute", '<a href="/x?a=1 & b=2" />;', []],
  ["class names are not text", '<i className="Avg ..." />;', []],
  ["avg", 'const c = { label: "Avg alarms" };', ["error:4.9"]],
  [
    "could not in a toast",
    'useFailureToast("Could not load users", []);',
    ["error:4.15"],
  ],
  [
    "approved fallback",
    'const c = { description: "The command could not be completed." };',
    [],
  ],
  [
    "toast title with a period",
    'useFailureToast("Failed to load users.", []);',
    ["error:4.14"],
  ],
  [
    "toast.add title with a period",
    'toast.add({ title: "Failed to save." });',
    ["error:4.14"],
  ],
  ["cannot be undone", "<p>This cannot be undone.</p>;", ["error:4.31"]],
  ["footage", "<p>Camera footage</p>;", ["error:4.32"]],
  ["edge alone", "<p>Restart the edge now</p>;", ["error:3.8"]],
  ["edge server", "<p>Restart the edge server now</p>;", []],
  ["logout", "<span>Logout</span>;", ["error:3.24"]],
  ["sign out", "<span>Sign out</span>;", []],
  ["rewind", '<i aria-label="Rewind" />;', ["error:3.11"]],
  ["icon component name is not text", "<RewindIcon />;", []],
  [
    "floorplan as one word",
    'const c = { title: "Floorplan" };',
    ["error:3.15"],
  ],
  ["persons", "<p>New Persons</p>;", ["error:3.3"]],
  [
    "text in a ternary",
    '<p>{ok ? "Saved" : "Loading..."}</p>;',
    ["error:4.22"],
  ],
  [
    "text in a template",
    "<i title={`Could not open ${name}`} />;",
    ["error:4.15"],
  ],
  ["button with a period", "<Button>Add camera.</Button>;", ["error:2"]],
  [
    "button description with a period",
    '<Button aria-description="The camera is offline." />;',
    [],
  ],
  ["label with a colon", "<FieldLabel>Name:</FieldLabel>;", ["error:2"]],
  [
    "panel description with a period",
    "<CardDescription>Last 24 hours.</CardDescription>;",
    ["error:4.2"],
  ],
  [
    "sentence split by markup",
    "<CardTitle>Open <b>the camera</b> now.</CardTitle>;",
    [],
  ],
  [
    "empty state with yet",
    '<EmptyState title="No users yet" />;',
    ["error:4.21"],
  ],
  ["approved yet", '<EmptyState title="No plays yet" />;', []],
  [
    "confirmation without a question",
    '<ConfirmDialog title="Delete camera" />;',
    ["error:4.23"],
  ],
  [
    "confirmation without a period",
    '<ConfirmDialog description="The camera stops" />;',
    ["error:4.31"],
  ],
  [
    "success without a period",
    '<p>{"Camera added successfully"}</p>;',
    ["error:5"],
  ],
  ["title case", "<Button>Add Camera</Button>;", ["warn:1"]],
  ["sentence case with an acronym", "<Button>Open PTZ controls</Button>;", []],
  ["proper noun", "<Button>Restart Edge</Button>;", []],
  [
    "placeholder without e.g.",
    '<Input placeholder="192.168.1.0/24" />;',
    ["warn:4.20"],
  ],
  ["placeholder with e.g.", '<Input placeholder="e.g. 192.168.1.0/24" />;', []],
  [
    "dialog title from data",
    "<DialogTitle>{camera.name}</DialogTitle>;",
    ["warn:4.30"],
  ],
  [
    "dialog title from a literal choice",
    '<DialogTitle>{isNew ? "Add user" : "Edit user"}</DialogTitle>;',
    [],
  ],
  ["raw payload", "<td>{rule.analyticId}</td>;", ["warn:6"]],
  ["mapped payload", "<td>{analyticLabel(rule.analyticId)}</td>;", []],
  [
    "toggle with both",
    '<b aria-pressed={on} aria-label={on ? "Hide" : "Show"} />;',
    ["error:2.1"],
  ],
  [
    "toggle with a fixed label",
    '<b aria-pressed={on} aria-label="Audio" />;',
    [],
  ],
  ["Intl date", 'new Intl.DateTimeFormat("en-GB");', ["error:2"]],
  ["locale date", "d.toLocaleDateString();", ["error:2"]],
];

for (const [name, source, expected] of cases)
  test(name, () => assert.deepEqual(rules(source), expected));

test("the shared date helper may use Intl", () => {
  assert.deepEqual(
    rules('new Intl.DateTimeFormat("en-GB");', "lib/format-date.ts"),
    [],
  );
});

test("api routes are not UI text", () => {
  assert.deepEqual(
    rules('const c = { title: "Loading..." };', "app/api/x/route.ts"),
    [],
  );
});

test("shared dialogs may take their title as a prop", () => {
  assert.deepEqual(
    rules("<DialogTitle>{title}</DialogTitle>;", "components/shared/a.tsx"),
    [],
  );
});

const doc =
  "Label kind alarm (kanonik): `area_dwell` `Dwelling alarm`,\n`dust_detected` `Dust\ndetected`. Label ini diturunkan";

const labels = (body) =>
  scan(
    new Map([
      [
        "config/display-labels.ts",
        `export const ALARM_KIND_LABEL = {${body}};`,
      ],
    ]),
    { kindLabels: documentedKindLabels(doc) },
  ).map((item) => item.message);

test("alarm kind labels matching the docs pass", () => {
  assert.deepEqual(
    labels('area_dwell: "Dwelling alarm", dust_detected: "Dust detected",'),
    [],
  );
});

test("alarm kind labels drifting from the docs fail", () => {
  assert.deepEqual(labels('area_dwell: "Dwelling Alarm", other: "Other",'), [
    'area_dwell is "Dwelling Alarm", docs say "Dwelling alarm"',
    'dust_detected is "missing", docs say "Dust detected"',
    "other is not documented in docs/ui-text.md §6.3",
  ]);
});
