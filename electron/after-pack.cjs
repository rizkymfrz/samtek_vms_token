const fs = require("node:fs");
const path = require("node:path");

exports.default = async (context) => {
  const from = path.join(process.env.SAMTEK_DESKTOP_STAGE, "node_modules");
  const resources =
    context.electronPlatformName === "darwin"
      ? path.join(
          context.appOutDir,
          `${context.packager.appInfo.productFilename}.app`,
          "Contents",
          "Resources",
        )
      : path.join(context.appOutDir, "resources");
  const modules = path.join(resources, "app-server", "node_modules");
  fs.cpSync(from, modules, { recursive: true, verbatimSymlinks: true });
  if (context.electronPlatformName === "win32") copySharpLibraries(modules);
};

const copySharpLibraries = (modules) => {
  const scope = path.join(modules, "@img");
  const packages = fs
    .readdirSync(scope)
    .filter((name) => name.startsWith("sharp-win32-"));
  if (packages.length === 0)
    throw new Error("the standalone build has no @img/sharp-win32-* package");
  for (const name of packages) {
    fs.cpSync(
      path.join("node_modules", "@img", name, "lib"),
      path.join(scope, name, "lib"),
      { recursive: true },
    );
  }
};
