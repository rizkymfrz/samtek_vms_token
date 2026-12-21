import assert from "node:assert/strict";
import { test } from "node:test";
import { approvedApiRoutes, scan } from "../../scripts/check-architecture.mjs";

const rules = (files, options) =>
  scan(new Map(Object.entries(files)), options).map(
    (item) => `${item.level}:${item.rule}`,
  );

const cases = [
  ["non-route file in app", { "app/cameras/helper.ts": "" }, ["error:3.1"]],
  ["route file in app", { "app/cameras/page.tsx": "" }, []],
  [
    "axios in ui",
    { "components/ui/a.tsx": 'import a from "axios";' },
    ["error:3.3", "error:6"],
  ],
  [
    "lib importing a feature",
    { "lib/a.ts": 'import { a } from "@/features/x/a";' },
    ["error:4"],
  ],
  [
    "relative layer escape",
    { "hooks/use-a.ts": 'import { a } from "../features/x/a";' },
    ["error:4"],
  ],
  [
    "deep cross-feature import",
    {
      "features/a/x.ts": 'import { b } from "@/features/b/lib/y";',
      "features/b/index.ts": "",
      "features/b/lib/y.ts": "",
    },
    ["error:4"],
  ],
  [
    "public cross-feature import",
    {
      "features/a/x.ts": 'import { b } from "@/features/b";',
      "features/b/index.ts": "",
    },
    [],
  ],
  [
    "circular import",
    {
      "lib/a.ts": 'import { b } from "./b";',
      "lib/b.ts": 'import { a } from "./a";',
    },
    ["error:4"],
  ],
  [
    "type-only cycle",
    {
      "lib/a.ts": 'import type { B } from "./b";',
      "lib/b.ts": 'import { a } from "./a";',
    },
    [],
  ],
  [
    "needless use client",
    { "features/a/a.tsx": '"use client";\nexport const A = () => <p />;' },
    ["warn:5"],
  ],
  [
    "needed use client",
    {
      "features/a/a.tsx":
        '"use client";\nexport const A = () => <p onClick={f} />;',
    },
    [],
  ],
  [
    "axios in feature component",
    { "features/a/components/a.tsx": 'import axios from "axios";' },
    ["error:6"],
  ],
  [
    "isAxiosError only",
    { "features/a/components/a.tsx": 'import { isAxiosError } from "axios";' },
    [],
  ],
  [
    "axios in service",
    { "features/a/services/a.ts": 'import axios from "axios";' },
    [],
  ],
  [
    "other state library",
    { "features/a/a.ts": 'import { atom } from "jotai";' },
    ["error:7"],
  ],
  [
    "outline button",
    { "features/a/a.tsx": '<Button variant="outline" />;' },
    ["error:8.1"],
  ],
  [
    "page button outside the shared toolbar",
    { "features/a/a.tsx": '<Button aria-label="Previous page" />;' },
    ["error:8.6"],
  ],
  [
    "page button in the shared toolbar",
    {
      "components/shared/list-toolbar.tsx":
        '<Button aria-label="Next page" />;',
    },
    [],
  ],
  ["outline badge", { "features/a/a.tsx": '<Badge variant="outline" />;' }, []],
  [
    "disabled opacity",
    { "features/a/a.tsx": '<i className="disabled:opacity-50" />;' },
    ["error:8.1"],
  ],
  [
    "alpha hover",
    { "features/a/a.tsx": "<i className={`hover:bg-primary/80`} />;" },
    ["error:8.1"],
  ],
  [
    "sheet outside navigation",
    { "features/a/a.tsx": 'import { Sheet } from "@/components/ui/sheet";' },
    ["error:8.2"],
  ],
  [
    "dialog header without icon",
    { "features/a/a.tsx": "<DialogHeader />;" },
    ["error:8.2"],
  ],
  [
    "dialog header with icon",
    { "features/a/a.tsx": "<DialogHeader icon={X} />;" },
    [],
  ],
  [
    "dialog width via class",
    { "features/a/a.tsx": '<DialogContent className="max-w-xl" />;' },
    ["error:8.2"],
  ],
  [
    "table head without icon",
    { "features/a/a.tsx": "<TableHead>Name</TableHead>;" },
    ["error:8.3"],
  ],
  [
    "select outside form without icon",
    { "features/a/a.tsx": "<SelectTrigger />;" },
    ["warn:8.4"],
  ],
  [
    "select in field with icon",
    { "features/a/a.tsx": "<Field><Pick icon={X} /></Field>;" },
    ["warn:8.4"],
  ],
  [
    "select in field without icon",
    { "features/a/a.tsx": "<Field><Pick /></Field>;" },
    [],
  ],
  ["file name case", { "features/a/MyCard.tsx": "" }, ["error:9"]],
  ["directory name case", { "features/myThing/a.ts": "" }, ["error:9"]],
  ["next segments", { "app/(app)/cameras/[cameraId]/page.tsx": "" }, []],
  ["hook file name", { "features/a/hooks/thing.ts": "" }, ["error:9"]],
  ["empty catch", { "lib/a.ts": "try { f(); } catch {}" }, ["warn:10"]],
  ["empty promise catch", { "lib/a.ts": "f().catch(() => {});" }, ["warn:10"]],
  [
    "stack trace in ui",
    { "features/a/a.tsx": "<p>{error.stack}</p>;" },
    ["error:10"],
  ],
];

cases.push(
  [
    "secondary public entry",
    {
      "features/a/x.ts": 'import { b } from "@/features/b/playback";',
      "features/b/index.ts": "",
      "features/b/playback.ts": 'export { b } from "./lib/y";',
      "features/b/lib/y.ts": "",
    },
    [],
  ],
  [
    "root file that is not an entry",
    {
      "features/a/x.ts": 'import { b } from "@/features/b/helpers";',
      "features/b/index.ts": "",
      "features/b/helpers.ts": "export const b = 1;",
    },
    ["error:4"],
  ],
  [
    "use client re-export of a client package",
    {
      "components/ui/a.tsx":
        '"use client";\nexport { A } from "@base-ui/react/a";',
    },
    [],
  ],
  [
    "icon on the first pick of a time picker",
    { "components/shared/time-picker.tsx": "<><Pick icon={X} /><Pick /></>;" },
    [],
  ],
  [
    "select rendered by a helper of a Field",
    {
      "features/a/a.tsx":
        "const C = () => <Pick />;\nexport const F = () => <Field><C /></Field>;",
    },
    [],
  ],
);

for (const [name, files, expected] of cases)
  test(name, () => assert.deepEqual(rules(files).sort(), expected.sort()));

test("api route handlers are limited to the documented list", () => {
  const apiRoutes = approvedApiRoutes(
    "`app/api/auth/`, `app/api/alerts/export/`",
  );
  assert.deepEqual(
    rules({ "app/api/auth/login/route.ts": "" }, { apiRoutes }),
    [],
  );
  assert.deepEqual(rules({ "app/api/secret/route.ts": "" }, { apiRoutes }), [
    "error:3.1",
  ]);
});
