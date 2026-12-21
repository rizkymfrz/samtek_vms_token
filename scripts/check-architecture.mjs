import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "@babel/parser";

const ROOTS = [
  "app",
  "components",
  "config",
  "features",
  "hooks",
  "lib",
  "providers",
  "types",
];

const APP_FILES =
  /^(?:page|layout|loading|error|global-error|not-found|global-not-found|forbidden|unauthorized|route|template|default|sitemap|robots|manifest|icon\d*|apple-icon\d*|opengraph-image\d*|twitter-image\d*|favicon)\.(?:tsx?|svg|ico|png|jpe?g|gif)$|\.css$/;

const KEBAB = /^[a-z0-9]+(?:[-.][a-z0-9]+)*$/;

const FORBIDDEN_LAYERS = {
  "components/ui/": ["features/", "app/", "lib/api/", "lib/axios/"],
  "components/shared/": ["features/", "app/"],
  "components/layout/": ["app/"],
  "features/": ["app/"],
  "hooks/": ["features/", "app/"],
  "lib/": ["features/", "components/", "app/"],
};

const UI_FORBIDDEN_PACKAGES = new Set(["axios", "@tanstack/react-query"]);

const OTHER_STATE_PACKAGES =
  /^(?:redux|react-redux|@reduxjs\/toolkit|jotai|recoil|mobx|mobx-react(?:-lite)?|valtio|swr)(?:\/|$)/;

const CLASS_RULES = [
  [
    /(?:^|[\s:])(?:data-\[disabled\]|data-disabled|aria-disabled|disabled):opacity-/,
    "disabled state must use the solid --*-disabled tokens, not opacity",
  ],
  [
    /(?:^|[\s:])hover:bg-(?:primary|secondary|destructive|muted)\/\d/,
    "hover must use a solid --*-hover token, not an alpha background",
  ],
];

const BROWSER_GLOBALS = new Set([
  "window",
  "document",
  "localStorage",
  "sessionStorage",
  "navigator",
  "indexedDB",
  "matchMedia",
]);

const SERVER_SAFE_PACKAGES =
  /^(?:react|next\/(?:link|image)|lucide-react|clsx|class-variance-authority|zod|date-fns)$/;

const SKIPPED_KEYS = new Set([
  "loc",
  "extra",
  "comments",
  "leadingComments",
  "trailingComments",
  "innerComments",
]);

const isNode = (value) =>
  value !== null && typeof value === "object" && typeof value.type === "string";

export const walk = (node, visit, ancestors) => {
  visit(node, ancestors);
  ancestors.push(node);
  for (const key in node) {
    if (SKIPPED_KEYS.has(key)) continue;
    const value = node[key];
    if (Array.isArray(value)) {
      for (const child of value)
        if (isNode(child)) walk(child, visit, ancestors);
    } else if (isNode(value)) {
      walk(value, visit, ancestors);
    }
  }
  ancestors.pop();
};

const resolveImport = (from, source, files) => {
  let base;
  if (source.startsWith("@/")) base = source.slice(2);
  else if (source.startsWith("."))
    base = posix.normalize(posix.join(posix.dirname(from), source));
  else return null;
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.mjs`,
    `${base}/index.ts`,
    `${base}/index.tsx`,
  ];
  return candidates.find((candidate) => files.has(candidate)) ?? base;
};

const isTypeOnly = (node) =>
  node.importKind === "type" ||
  node.exportKind === "type" ||
  (node.specifiers?.length > 0 &&
    node.specifiers.every(
      (item) => item.importKind === "type" || item.exportKind === "type",
    ));

const isPublicEntry = (file, files) =>
  /^features\/[^/]+\/[^/]+\.ts$/.test(file) &&
  files.has(file) &&
  files
    .get(file)
    .replace(
      /export\s+(?:type\s+)?(?:\*|\{[^}]*\})\s+from\s+["'][^"']+["'];?/g,
      "",
    )
    .trim() === "" &&
  files.get(file).trim() !== "";

const featureOf = (file) => /^features\/([^/]+)\//.exec(file)?.[1] ?? null;

const jsxName = (node) =>
  node.name.type === "JSXIdentifier" ? node.name.name : null;

const findAttribute = (node, name) =>
  node.attributes.find(
    (item) => item.type === "JSXAttribute" && item.name.name === name,
  );

const hasSpread = (node) =>
  node.attributes.some((item) => item.type === "JSXSpreadAttribute");

const literalValue = (attribute) => {
  const value = attribute?.value;
  if (value?.type === "StringLiteral") return value.value;
  if (
    value?.type === "JSXExpressionContainer" &&
    value.expression.type === "StringLiteral"
  )
    return value.expression.value;
  return null;
};

const checkPath = (file, report, apiRoutes) => {
  const segments = file.split("/");
  const name = segments.at(-1);
  for (const segment of segments.slice(1, -1)) {
    const bare = segment
      .replace(/^\((.*)\)$/, "$1")
      .replace(/^_/, "")
      .replace(/^@/, "");
    if (/^\[.*\]$/.test(segment) || KEBAB.test(bare)) continue;
    report("error", "9", 1, `directory "${segment}" is not kebab-case`);
  }
  if (!KEBAB.test(name.replace(/^_/, "")))
    report("error", "9", 1, `file name "${name}" is not kebab-case`);
  if (
    segments.at(-2) === "hooks" &&
    !/^use-.+\.tsx?$/.test(name) &&
    name !== "index.ts"
  )
    report("error", "9", 1, `hook file "${name}" must be named use-<name>.ts`);
  if (
    segments[0] === "app" &&
    !file.startsWith("app/showcase/") &&
    !APP_FILES.test(name)
  )
    report(
      "error",
      "3.1",
      1,
      "app/ only holds Next.js route files; move this to features/",
    );
  if (
    file.startsWith("app/api/") &&
    /^route\.tsx?$/.test(name) &&
    apiRoutes &&
    !apiRoutes.has(segments[2])
  )
    report(
      "error",
      "3.1",
      1,
      `app/api/${segments[2]}/ is not in the approved route handler list in docs/architecture.md`,
    );
};

const checkImport = (file, node, files, edges, report) => {
  const source = node.source.value;
  const line = node.loc.start.line;
  const typeOnly = isTypeOnly(node);
  const target = resolveImport(file, source, files);
  if (target === null) {
    if (typeOnly) return;
    if (file.startsWith("components/ui/") && UI_FORBIDDEN_PACKAGES.has(source))
      report("error", "3.3", line, `components/ui must not import "${source}"`);
    const isComponent =
      file.startsWith("components/") ||
      /^features\/[^/]+\/components\//.test(file);
    const onlyErrorGuard =
      node.specifiers?.length > 0 &&
      node.specifiers.every((item) => item.imported?.name === "isAxiosError");
    if (source === "axios" && isComponent && !onlyErrorGuard)
      report("error", "6", line, "UI components must not call axios directly");
    if (OTHER_STATE_PACKAGES.test(source))
      report(
        "error",
        "7",
        line,
        `"${source}" is not an approved state library (TanStack Query, or Zustand if needed)`,
      );
    return;
  }
  if (files.has(target) && !typeOnly) edges.add(target);
  for (const [layer, banned] of Object.entries(FORBIDDEN_LAYERS)) {
    if (!file.startsWith(layer)) continue;
    if (file.startsWith("components/ui/") && file.includes("showcase"))
      continue;
    if (banned.some((prefix) => `${target}/`.startsWith(prefix)))
      report(
        "error",
        "4",
        line,
        `${layer} must not import from "${source}"${typeOnly ? " (type import)" : ""}`,
      );
  }
  const owner = featureOf(file);
  const other = featureOf(target);
  if (
    owner &&
    other &&
    owner !== other &&
    files.has(`features/${other}/index.ts`) &&
    target !== `features/${other}/index.ts` &&
    !isPublicEntry(target, files)
  )
    report(
      "error",
      "4",
      line,
      `deep import into feature "${other}"; use its public interface @/features/${other}`,
    );
};

const checkJsx = (file, node, ancestors, hasField, report) => {
  const name = jsxName(node);
  if (!name) return;
  const line = node.loc.start.line;
  if (
    name === "Button" &&
    literalValue(findAttribute(node, "variant")) === "outline"
  )
    report(
      "error",
      "8.1",
      line,
      'Button has no "outline" variant; use "secondary"',
    );
  if (file.startsWith("components/ui/")) return;
  const pageLabel = literalValue(findAttribute(node, "aria-label"));
  if (
    (pageLabel === "Previous page" || pageLabel === "Next page") &&
    !file.startsWith("components/shared/") &&
    file !== "features/analytics/components/compact-pager.tsx"
  )
    report(
      "error",
      "8.6",
      line,
      "page buttons belong in ListToolbar or PageStepper (components/shared/list-toolbar.tsx)",
    );
  const needsIcon = {
    DialogHeader: "8.2",
    ConfirmDialog: "8.2",
    TableHead: "8.3",
  };
  if (needsIcon[name] && !findAttribute(node, "icon") && !hasSpread(node))
    report("error", needsIcon[name], line, `<${name}> requires the icon prop`);
  if (name === "DialogContent") {
    const classes = literalValue(findAttribute(node, "className"));
    if (classes && /(?:^|[\s:])max-w-/.test(classes))
      report(
        "error",
        "8.2",
        line,
        "widen DialogContent with the size prop, not className",
      );
  }
  if (
    (name === "SelectTrigger" || name === "Pick") &&
    file !== "components/shared/pick.tsx" &&
    file !== "components/shared/time-picker.tsx" &&
    !hasSpread(node)
  ) {
    const inForm = ancestors.some(
      (item) =>
        item.type === "JSXElement" &&
        ["Field", "form"].includes(jsxName(item.openingElement)),
    );
    const hasIcon = Boolean(findAttribute(node, "icon"));
    if (inForm && hasIcon)
      report(
        "warn",
        "8.4",
        line,
        `<${name}> inside a form should not have an icon`,
      );
    if (!inForm && !hasIcon && !hasField)
      report(
        "warn",
        "8.4",
        line,
        `<${name}> outside a form requires the icon prop`,
      );
  }
};

const isEmptyFunction = (node) =>
  (node?.type === "ArrowFunctionExpression" ||
    node?.type === "FunctionExpression") &&
  node.body.type === "BlockStatement" &&
  node.body.body.length === 0;

const checkFile = (file, source, files, edges, report) => {
  let ast;
  try {
    ast = parse(source, {
      sourceType: "module",
      plugins: file.endsWith(".tsx")
        ? ["typescript", "jsx"]
        : file.endsWith(".ts")
          ? ["typescript"]
          : ["jsx"],
    });
  } catch (error) {
    report("error", "parse", error.loc?.line ?? 1, error.message);
    return;
  }
  const isShowcase = file.startsWith("app/showcase/");
  const directive = ast.program.directives.find(
    (item) => item.value.value === "use client",
  );
  let needsClient = /(?:^|\/)(?:global-)?error\.tsx$/.test(file);
  walk(
    ast.program,
    (node, ancestors) => {
      switch (node.type) {
        case "ImportDeclaration":
          checkImport(file, node, files, edges, report);
          if (
            !isTypeOnly(node) &&
            !/^(?:\.|@\/)/.test(node.source.value) &&
            !SERVER_SAFE_PACKAGES.test(node.source.value)
          )
            needsClient = true;
          if (
            !isShowcase &&
            node.source.value === "@/components/ui/sheet" &&
            file !== "components/ui/sidebar.tsx" &&
            !file.startsWith("components/layout/")
          )
            report(
              "error",
              "8.2",
              node.loc.start.line,
              "Sheet is only for navigation panels; use Dialog",
            );
          break;
        case "ExportNamedDeclaration":
        case "ExportAllDeclaration":
          if (node.source) {
            checkImport(file, node, files, edges, report);
            if (
              !isTypeOnly(node) &&
              !/^(?:\.|@\/)/.test(node.source.value) &&
              !SERVER_SAFE_PACKAGES.test(node.source.value)
            )
              needsClient = true;
          }
          break;
        case "StringLiteral":
        case "TemplateElement": {
          if (isShowcase) break;
          const text =
            node.type === "StringLiteral" ? node.value : node.value.raw;
          for (const [pattern, message] of CLASS_RULES)
            if (pattern.test(text))
              report("error", "8.1", node.loc.start.line, message);
          break;
        }
        case "JSXOpeningElement":
          if (!isShowcase)
            checkJsx(file, node, ancestors, source.includes("<Field"), report);
          break;
        case "JSXAttribute":
          if (/^(?:on[A-Z]|ref$)/.test(node.name.name)) needsClient = true;
          break;
        case "JSXSpreadAttribute":
        case "ClassDeclaration":
          needsClient = true;
          break;
        case "Identifier":
          if (BROWSER_GLOBALS.has(node.name)) needsClient = true;
          break;
        case "CatchClause":
          if (node.body.body.length === 0)
            report(
              "warn",
              "10",
              node.loc.start.line,
              "empty catch block hides the error",
            );
          break;
        case "CallExpression": {
          const { callee } = node;
          if (
            callee.type === "Identifier" &&
            /^(?:use(?:[A-Z].*)?|createContext)$/.test(callee.name)
          )
            needsClient = true;
          if (
            callee.type === "MemberExpression" &&
            callee.property.name === "catch" &&
            node.arguments.length === 1 &&
            isEmptyFunction(node.arguments[0])
          )
            report(
              "warn",
              "10",
              node.loc.start.line,
              "empty .catch() hides the error",
            );
          break;
        }
        case "MemberExpression":
        case "OptionalMemberExpression":
          if (
            file.endsWith(".tsx") &&
            node.property.name === "stack" &&
            node.object.type === "Identifier" &&
            /^(?:e|err|error)$/i.test(node.object.name)
          )
            report(
              "error",
              "10",
              node.loc.start.line,
              "do not expose a stack trace in UI code",
            );
          break;
      }
    },
    [],
  );
  if (directive && !needsClient && !isShowcase)
    report(
      "warn",
      "5",
      directive.loc.start.line,
      '"use client" with no hook, event handler, or browser API in this file',
    );
};

const findCycles = (graph) => {
  const index = new Map();
  const low = new Map();
  const onStack = new Set();
  const stack = [];
  const cycles = [];
  const visit = (node) => {
    index.set(node, index.size);
    low.set(node, index.get(node));
    stack.push(node);
    onStack.add(node);
    for (const next of graph.get(node) ?? []) {
      if (!index.has(next)) {
        visit(next);
        low.set(node, Math.min(low.get(node), low.get(next)));
      } else if (onStack.has(next)) {
        low.set(node, Math.min(low.get(node), index.get(next)));
      }
    }
    if (low.get(node) !== index.get(node)) return;
    const component = stack.splice(stack.lastIndexOf(node));
    for (const member of component) onStack.delete(member);
    if (component.length > 1 || graph.get(node)?.has(node))
      cycles.push(component.sort());
  };
  for (const node of graph.keys()) if (!index.has(node)) visit(node);
  return cycles;
};

export const approvedApiRoutes = (doc) =>
  new Set(
    [...doc.matchAll(/app\/api\/([a-z0-9-]+)\//g)].map((match) => match[1]),
  );

export const scan = (files, { apiRoutes = null } = {}) => {
  const findings = [];
  const graph = new Map();
  for (const [file, source] of files) {
    const report = (level, rule, line, message) =>
      findings.push({ level, rule, file, line, message });
    checkPath(file, report, apiRoutes);
    if (!/\.(?:tsx?|mjs)$/.test(file)) continue;
    const edges = new Set();
    graph.set(file, edges);
    checkFile(file, source, files, edges, report);
  }
  for (const cycle of findCycles(graph))
    findings.push({
      level: "error",
      rule: "4",
      file: cycle[0],
      line: 1,
      message: `circular dependency: ${cycle.join(" <-> ")}`,
    });
  return findings;
};

const main = () => {
  const started = performance.now();
  const listed = execFileSync(
    "git",
    [
      "ls-files",
      "-z",
      "--cached",
      "--others",
      "--exclude-standard",
      "--",
      ...ROOTS,
    ],
    { encoding: "utf8" },
  );
  const files = new Map();
  for (const file of listed.split("\0"))
    if (file && existsSync(file))
      files.set(
        file,
        /\.(?:tsx?|mjs)$/.test(file) ? readFileSync(file, "utf8") : "",
      );
  const findings = scan(files, {
    apiRoutes: approvedApiRoutes(readFileSync("docs/architecture.md", "utf8")),
  }).sort(
    (a, b) =>
      a.level.localeCompare(b.level) ||
      a.rule.localeCompare(b.rule, "en", { numeric: true }) ||
      a.file.localeCompare(b.file) ||
      a.line - b.line,
  );
  for (const { level, rule, file, line, message } of findings)
    console.log(
      `${level.padEnd(5)}  §${rule.padEnd(3)}  ${file}:${line}  ${message}`,
    );
  const errors = findings.filter((item) => item.level === "error").length;
  console.log(
    `${files.size} files, ${errors} errors, ${findings.length - errors} warnings, ${Math.round(performance.now() - started)}ms`,
  );
  if (errors > 0) process.exitCode = 1;
};

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main();
