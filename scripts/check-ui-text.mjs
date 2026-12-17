import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "@babel/parser";
import { walk } from "./check-architecture.mjs";

const ROOTS = ["app", "components", "config", "features", "hooks", "lib"];

const SKIPPED_FILES =
  /^(?:app\/api\/|app\/showcase\/|components\/ui\/(?!sidebar\.tsx$))/;

const TEXT_ATTRIBUTES = new Set([
  "alt",
  "aria-description",
  "aria-label",
  "cancelLabel",
  "confirmLabel",
  "createLabel",
  "deleteLabel",
  "description",
  "addLabel",
  "label",
  "placeholder",
  "removeLabel",
  "title",
]);

const TEXT_KEYS = new Set([
  "confirmLabel",
  "description",
  "label",
  "placeholder",
  "title",
]);

const HEADING_ELEMENTS = new Set([
  "Button",
  "CardTitle",
  "DialogTitle",
  "FieldLabel",
  "TabsTrigger",
]);

const HEADING_PROPS = new Set([
  "confirmLabel",
  "createLabel",
  "deleteLabel",
  "label",
]);

const PHRASE_RULES = [
  [/\.\.\./, "4.22", 'use the single ellipsis character "…", not "..."'],
  [/(?:^|\s)&(?:\s|$)/, "4.11", 'write "and", not "&"'],
  [/\bAvg\b/, "4.9", 'write "Average", not "Avg"'],
  [/^Could not\b/, "4.15", 'use "Failed to {verb} {object}", not "Could not"'],
  [/\bcannot be undone\b/i, "4.31", 'drop "This cannot be undone."'],
  [/\bfootage\b/i, "4.32", 'do not use "footage"'],
  [
    /\b(?:the|this|an) edge\b(?! servers?\b)/,
    "3.8",
    'write "edge server", not "edge" on its own',
  ],
  [/\b(?:Logout|Log out)\b/i, "3.24", 'use "Sign out"'],
  [/\bLog in\b/i, "3.24", 'use "Sign in"'],
  [/\bRe-?ID\b/, "3.4", 'write "Person re-identification" in full'],
  [/\b(?:Rewind|Fast forward)\b/, "3.11", 'use "Slower" or "Faster"'],
  [/\bFloorplans?\b/, "3.15", 'write "Floor plan" as two words'],
  [/\bFOV\b/, "3.15", 'write "Field of view"'],
  [/\bPolice No\b/, "3.16", 'write "Police number"'],
  [/\b(?:Ptz|ptz)\b/, "4.19", 'write "PTZ" in uppercase'],
  [/\bPpe\b/, "4.19", 'write "PPE" in uppercase'],
  [/\bPersons\b/, "3.3", 'use "People", not "Persons"'],
  [/\bPhone (?:use|calls)\b/, "3.6", 'use "Phone calling"'],
  [/\bRe-Identification\b/, "6.1", "use sentence case: re-identification"],
];

const DATE_FILES = new Set([
  "lib/format-date.ts",
  "features/dashboard/lib/format.ts",
  "components/layout/header-clock.tsx",
]);

const APPROVED_YET = new Set(["No plays yet"]);
const DATA_DIALOGS = /^features\/(?:alerts|tickets)\//;

const PROPER_WORDS = new Set([
  "A",
  "B",
  "Edge",
  "Excel",
  "Samtek",
  "Telegram",
  "Uniview",
  "WebRTC",
  "WebSocket",
  "WhatsApp",
  "Jakarta",
  "Asia",
  "Ctrl",
]);

const isTitleCase = (text) => {
  if (/[.!?]/.test(text)) return false;
  const words = text
    .split(/[\s/]+/)
    .filter((word) => /^[A-Za-z][A-Za-z'-]*$/.test(word));
  if (words.length < 2 || words.length > 6) return false;
  return words
    .slice(1)
    .some(
      (word) =>
        /^[A-Z][a-z]/.test(word) &&
        !PROPER_WORDS.has(word) &&
        !/[a-z][A-Z]/.test(word),
    );
};

const textsOf = (node) => {
  if (!node) return [];
  switch (node.type) {
    case "StringLiteral":
      return [node.value];
    case "TemplateLiteral":
      return [node.quasis.map((part) => part.value.cooked).join("{}")];
    case "JSXExpressionContainer":
      return textsOf(node.expression);
    case "ConditionalExpression":
      return [...textsOf(node.consequent), ...textsOf(node.alternate)];
    case "LogicalExpression":
      return node.operator === "&&"
        ? textsOf(node.right)
        : [...textsOf(node.left), ...textsOf(node.right)];
    default:
      return [];
  }
};

const elementName = (node) =>
  node?.name?.type === "JSXIdentifier" ? node.name.name : null;

const attributeOf = (element, name) =>
  element.attributes.find(
    (item) => item.type === "JSXAttribute" && item.name.name === name,
  );

const hasDataExpression = (children) =>
  children.some(
    (child) =>
      child.type === "JSXExpressionContainer" &&
      child.expression.type !== "JSXEmptyExpression" &&
      textsOf(child).length === 0,
  );

const RAW_FIELDS = new Set(["kind", "analyticId", "analytic_id", "recognizer"]);

const checkText = (raw, context, report) => {
  const text = raw.replace(/\s+/g, " ").trim();
  if (!/[A-Za-z&]/.test(text) && context.prop !== "placeholder") return;
  const { line, element, prop, isWhole } = context;
  const quoted = `"${text.length > 70 ? `${text.slice(0, 67)}...` : text}"`;
  for (const [pattern, rule, message] of PHRASE_RULES)
    if (pattern.test(text))
      report("error", rule, line, `${message}: ${quoted}`);
  if (/\bsuccessfully$/.test(text) && isWhole)
    report(
      "error",
      "5",
      line,
      `success message must end with a period: ${quoted}`,
    );
  if (!isWhole) return;
  const isEmptyTitle =
    prop === "title" && ["EmptyState", "PanelEmpty"].includes(element);
  const isHeading =
    (prop === null && HEADING_ELEMENTS.has(element)) ||
    isEmptyTitle ||
    (element !== null && HEADING_PROPS.has(prop));
  if (isHeading && /[^.]\.$/.test(text))
    report(
      "error",
      "2",
      line,
      `titles, labels and buttons take no period: ${quoted}`,
    );
  if (element === "FieldLabel" && /:$/.test(text))
    report("error", "2", line, `form labels take no colon: ${quoted}`);
  if (element === "CardDescription" && /[^.]\.$/.test(text))
    report(
      "error",
      "4.2",
      line,
      `panel descriptions take no period: ${quoted}`,
    );
  if (isEmptyTitle && /\byet$/.test(text) && !APPROVED_YET.has(text))
    report("error", "4.21", line, `empty states do not use "yet": ${quoted}`);
  if (element === "ConfirmDialog" && prop === "title" && !/\?$/.test(text))
    report(
      "error",
      "4.23",
      line,
      `confirmation titles are questions: ${quoted}`,
    );
  if (
    element === "ConfirmDialog" &&
    prop === "description" &&
    !/\.$/.test(text)
  )
    report(
      "error",
      "4.31",
      line,
      `confirmation descriptions end with a period: ${quoted}`,
    );
  if ((isHeading || prop === "title") && isTitleCase(text))
    report(
      "warn",
      "1",
      line,
      `looks like Title Case, use sentence case: ${quoted}`,
    );
  if (
    prop === "placeholder" &&
    !/^e\.g\. /.test(text) &&
    /^(?:https?:\/\/|wss?:\/\/|rtsp:\/\/|\+?\d[\d ./:-]{5,}$|\S+@\S+\.\S+$)/.test(
      text,
    )
  )
    report(
      "warn",
      "4.20",
      line,
      `example placeholders start with "e.g.": ${quoted}`,
    );
};

const checkToastTitle = (node, line, report) => {
  for (const text of textsOf(node))
    if (/[^.]\.$/.test(text.trim()))
      report("error", "4.14", line, `toast titles take no period: "${text}"`);
};

const checkFile = (file, source, report) => {
  let ast;
  try {
    ast = parse(source, {
      sourceType: "module",
      plugins: file.endsWith(".tsx") ? ["typescript", "jsx"] : ["typescript"],
    });
  } catch (error) {
    report("error", "parse", error.loc?.line ?? 1, error.message);
    return;
  }
  const emit = (node, element, prop) => {
    const texts = textsOf(node);
    for (const text of texts)
      checkText(
        text,
        { line: node.loc.start.line, element, prop, isWhole: true },
        report,
      );
  };
  walk(
    ast.program,
    (node, ancestors) => {
      const line = node.loc?.start.line ?? 1;
      switch (node.type) {
        case "JSXText": {
          const parent = ancestors.at(-1);
          const element =
            parent?.type === "JSXElement"
              ? elementName(parent.openingElement)
              : null;
          if (["code", "pre", "style", "script"].includes(element)) break;
          const meaningful = parent?.children?.filter(
            (child) =>
              !(child.type === "JSXText" && !child.value.trim()) &&
              !(
                child.type === "JSXElement" &&
                /Icon$/.test(elementName(child.openingElement) ?? "")
              ),
          );
          checkText(
            node.value,
            { line, element, prop: null, isWhole: meaningful?.length === 1 },
            report,
          );
          break;
        }
        case "JSXExpressionContainer": {
          const parent = ancestors.at(-1);
          if (parent?.type === "JSXElement")
            emit(node, elementName(parent.openingElement), null);
          break;
        }
        case "JSXAttribute":
          if (TEXT_ATTRIBUTES.has(node.name.name) && node.value)
            emit(node.value, elementName(ancestors.at(-1)), node.name.name);
          break;
        case "ObjectProperty": {
          const key = node.key.name ?? node.key.value;
          if (!node.computed && TEXT_KEYS.has(key)) emit(node.value, null, key);
          break;
        }
        case "JSXOpeningElement": {
          const pressed = attributeOf(node, "aria-pressed");
          const label = attributeOf(node, "aria-label");
          if (
            pressed &&
            label?.value?.type === "JSXExpressionContainer" &&
            label.value.expression.type === "ConditionalExpression"
          )
            report(
              "error",
              "2.1",
              line,
              "a toggle uses aria-pressed or a changing label, not both",
            );
          break;
        }
        case "JSXElement": {
          const name = elementName(node.openingElement);
          if (
            (name === "DialogTitle" || name === "DialogDescription") &&
            !DATA_DIALOGS.test(file) &&
            !file.startsWith("components/shared/") &&
            hasDataExpression(node.children)
          )
            report(
              "warn",
              "4.30",
              line,
              `<${name}> should be fixed text; show data in the dialog body`,
            );
          for (const child of node.children) {
            if (child.type !== "JSXExpressionContainer") continue;
            const value = child.expression;
            if (
              (value.type === "MemberExpression" ||
                value.type === "OptionalMemberExpression") &&
              !value.computed &&
              RAW_FIELDS.has(value.property.name)
            )
              report(
                "warn",
                "6",
                line,
                `".${value.property.name}" is rendered raw; map it to a display label`,
              );
          }
          break;
        }
        case "CallExpression": {
          const { callee } = node;
          if (
            callee.type === "Identifier" &&
            callee.name === "useFailureToast"
          ) {
            emit(node.arguments[0], null, "toastTitle");
            checkToastTitle(node.arguments[0], line, report);
          }
          if (
            callee.type === "MemberExpression" &&
            callee.property.name === "add" &&
            callee.object.type === "Identifier" &&
            /toast/i.test(callee.object.name) &&
            node.arguments[0]?.type === "ObjectExpression"
          ) {
            const title = node.arguments[0].properties.find(
              (item) =>
                item.type === "ObjectProperty" && item.key.name === "title",
            );
            if (title) checkToastTitle(title.value, line, report);
          }
          if (
            callee.type === "MemberExpression" &&
            ["toLocaleDateString", "toLocaleTimeString"].includes(
              callee.property.name,
            ) &&
            !DATE_FILES.has(file)
          )
            report(
              "error",
              "2",
              line,
              `format dates with lib/format-date.ts, not ${callee.property.name}()`,
            );
          break;
        }
        case "MemberExpression":
          if (
            node.object.type === "Identifier" &&
            node.object.name === "Intl" &&
            node.property.name === "DateTimeFormat" &&
            !DATE_FILES.has(file)
          )
            report(
              "error",
              "2",
              line,
              "format dates with lib/format-date.ts, not Intl.DateTimeFormat",
            );
          break;
      }
    },
    [],
  );
};

export const documentedKindLabels = (doc) => {
  const section =
    /Label kind alarm \(kanonik\):([\s\S]*?)Label ini diturunkan/.exec(doc);
  if (!section) return null;
  return Object.fromEntries(
    [...section[1].matchAll(/`([a-z_]+)`\s+`([^`]+)`/g)].map((match) => [
      match[1],
      match[2].replace(/\s+/g, " "),
    ]),
  );
};

const LABELS_FILE = "config/display-labels.ts";

const checkKindLabels = (source, expected, findings) => {
  const block = /ALARM_KIND_LABEL[^=]*=\s*\{([\s\S]*?)\};/.exec(source);
  const actual = Object.fromEntries(
    [...(block?.[1] ?? "").matchAll(/(\w+):\s*"([^"]+)"/g)].map((match) => [
      match[1],
      match[2],
    ]),
  );
  const report = (message) =>
    findings.push({
      level: "error",
      rule: "6.3",
      file: LABELS_FILE,
      line: 1,
      message,
    });
  if (!expected) {
    report("the alarm kind label list was not found in docs/ui-text.md §6.3");
    return;
  }
  for (const [kind, label] of Object.entries(expected))
    if (actual[kind] !== label)
      report(`${kind} is "${actual[kind] ?? "missing"}", docs say "${label}"`);
  for (const kind of Object.keys(actual))
    if (!(kind in expected))
      report(`${kind} is not documented in docs/ui-text.md §6.3`);
};

export const scan = (files, { kindLabels } = {}) => {
  const findings = [];
  for (const [file, source] of files) {
    if (!/\.tsx?$/.test(file) || SKIPPED_FILES.test(file)) continue;
    checkFile(file, source, (level, rule, line, message) =>
      findings.push({ level, rule, file, line, message }),
    );
  }
  if (kindLabels !== undefined && files.has(LABELS_FILE))
    checkKindLabels(files.get(LABELS_FILE), kindLabels, findings);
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
    if (/\.tsx?$/.test(file) && existsSync(file))
      files.set(file, readFileSync(file, "utf8"));
  const findings = scan(files, {
    kindLabels: documentedKindLabels(readFileSync("docs/ui-text.md", "utf8")),
  }).sort(
    (a, b) =>
      a.level.localeCompare(b.level) ||
      a.rule.localeCompare(b.rule, "en", { numeric: true }) ||
      a.file.localeCompare(b.file) ||
      a.line - b.line,
  );
  for (const { level, rule, file, line, message } of findings)
    console.log(
      `${level.padEnd(5)}  §${rule.padEnd(4)}  ${file}:${line}  ${message}`,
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
