import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const LIBRARIES = new Set();
const NO_ERREXIT = new Set();
const DOCUMENTED_IN = ["README.md"];
const HEREDOC = /<<-?\s*['"]?(\w+)['"]?/;
const FUNCTION = /^([A-Za-z_][A-Za-z0-9_]*)\(\) \{/;
const QUOTED = /"(?:[^"\\]|\\.)*"|'[^']*'/g;
const CONTINUES = /(?:\\|&&|\|\||\|)$/;

const codeLines = (lines) => {
  const code = new Set();
  let inside = null;
  lines.forEach((line, index) => {
    if (inside !== null) {
      if (line === inside) inside = null;
      return;
    }
    inside = HEREDOC.exec(line)?.[1] ?? null;
    code.add(index);
  });
  return code;
};

const checkHeader = (name, lines, report) => {
  const first = lines[0] ?? "";
  if (LIBRARIES.has(name)) {
    if (first.startsWith("#!"))
      report(1, "S1", "a sourced library has no shebang");
    return;
  }
  if (first !== "#!/usr/bin/env bash")
    report(1, "S1", "the first line must be '#!/usr/bin/env bash'");
  const wanted = NO_ERREXIT.has(name)
    ? "set -uo pipefail"
    : "set -euo pipefail";
  if (lines[1] !== wanted)
    report(2, "S2", `the second line must be '${wanted}'`);
};

const checkBlankLines = (lines, code, report) => {
  lines.forEach((line, index) => {
    if (line.trim() || !code.has(index)) return;
    const before = lines[index - 1] ?? "";
    const after = lines[index + 1] ?? "";
    const allowed =
      before.startsWith("set -") ||
      before === "}" ||
      FUNCTION.test(after) ||
      before.startsWith("source ") ||
      after.startsWith("source ");
    if (!allowed)
      report(
        index + 1,
        "S4",
        "blank line inside a block: allowed only after 'set', beside a function or beside 'source'",
      );
  });
};

const checkLines = (lines, code, report) => {
  lines.forEach((line, index) => {
    if (!code.has(index)) return;
    const number = index + 1;
    if (line.trimStart().startsWith("#")) {
      if (index !== 0 || !line.startsWith("#!"))
        report(number, "S3", "comment");
      return;
    }
    const bare = line.replace(QUOTED, '""');
    if (bare.includes("`"))
      report(number, "S5", "backtick command substitution: use $( )");
    if (/(?:^|[\s;(!])\[\s/.test(bare))
      report(number, "S5", "single-bracket test: use [[ ]]");
    const name = FUNCTION.exec(line)?.[1];
    if (name && !/^[a-z][a-z0-9_]*$/.test(name))
      report(number, "S6", `function '${name}' is not snake_case`);
    const constant = /^\s*readonly\s+([A-Za-z_][A-Za-z0-9_]*)=/.exec(line)?.[1];
    if (constant && !/^[A-Z][A-Z0-9_]*$/.test(constant))
      report(number, "S6", `constant '${constant}' is not UPPER_SNAKE`);
    const variable = /^\s*(?:local\s+)?([A-Za-z_][A-Za-z0-9_]*)=/.exec(
      line,
    )?.[1];
    if (variable && !/^(?:[a-z][a-z0-9_]*|[A-Z][A-Z0-9_]*)$/.test(variable))
      report(number, "S6", `variable '${variable}' is not snake_case`);
  });
};

const checkIndent = (lines, code, report) => {
  let previous = null;
  lines.forEach((line, index) => {
    if (!code.has(index) || !line.trim()) return;
    const indent = line.length - line.replace(/^ +/, "").length;
    if (indent % 2)
      report(
        index + 1,
        "S10",
        `indent of ${indent} spaces is not a multiple of 2`,
      );
    else if (
      previous &&
      indent - previous.indent > 2 &&
      !CONTINUES.test(previous.line.trimEnd())
    )
      report(
        index + 1,
        "S10",
        `indent grows by ${indent - previous.indent}: two spaces per level`,
      );
    previous = { indent, line };
  });
};

const checkHygiene = (text, report) => {
  const lines = text.split("\n");
  lines.forEach((line, index) => {
    if (line.includes("\t")) report(index + 1, "S7", "tab");
    if (line !== line.trimEnd()) report(index + 1, "S7", "trailing whitespace");
  });
  if (!text.endsWith("\n") || text.endsWith("\n\n"))
    report(lines.length, "S7", "the file must end with exactly one newline");
};

const findBash = () => {
  if (process.platform !== "win32") return "bash";
  let folder = execFileSync("git", ["--exec-path"], {
    encoding: "utf8",
  }).trim();
  while (dirname(folder) !== folder) {
    const candidate = join(folder, "bin", "bash.exe");
    if (existsSync(candidate)) return candidate;
    folder = dirname(folder);
  }
  return "bash";
};

const files = execFileSync(
  "git",
  [
    "ls-files",
    "-z",
    "--cached",
    "--others",
    "--exclude-standard",
    "--",
    "*.sh",
  ],
  { encoding: "utf8" },
)
  .split("\0")
  .filter((file) => file && existsSync(file));

const findings = [];
const docs = DOCUMENTED_IN.map((file) => readFileSync(file, "utf8")).join("\n");
const bash = findBash();

for (const file of files) {
  const report = (line, rule, message) =>
    findings.push(`${file}:${line}: [${rule}] ${message}`);
  const text = readFileSync(file, "utf8");
  const lines = text.split("\n");
  if (lines.at(-1) === "") lines.pop();
  const code = codeLines(lines);
  checkHeader(basename(file), lines, report);
  checkBlankLines(lines, code, report);
  checkLines(lines, code, report);
  checkIndent(lines, code, report);
  checkHygiene(text, report);
  if (!docs.includes(basename(file)))
    report(1, "S8", `not mentioned in ${DOCUMENTED_IN.join(" or ")}`);
  const syntax = spawnSync(bash, ["-n", file], { encoding: "utf8" });
  if (syntax.status !== 0)
    report(
      1,
      "S9",
      `bash -n: ${syntax.error?.message ?? syntax.stderr.trim()}`,
    );
}

if (files.length > 0) {
  const lint = spawnSync(
    "shellcheck",
    ["--shell=bash", "-x", "-e", "SC1091", ...files],
    { encoding: "utf8" },
  );
  if (lint.error?.code === "ENOENT")
    console.warn("note: shellcheck not installed, S9 ran bash -n only");
  else if (lint.status !== 0)
    findings.push(
      `[S9] shellcheck:\n${lint.error?.message ?? (lint.stdout + lint.stderr).trim()}`,
    );
}

for (const finding of findings) console.log(finding);

if (findings.length > 0) {
  console.error(`${findings.length} shell problem(s); see docs/shell.md`);
  process.exitCode = 1;
} else console.log(`OK: ${files.length} shell scripts follow docs/shell.md`);
