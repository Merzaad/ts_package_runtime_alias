import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "jsonc-parser";

import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const tsconfigPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../package/tsconfig.json",
);

const tsconfig = parse(fs.readFileSync(tsconfigPath, "utf8"));

const packageRoot = path.dirname(tsconfigPath);

const paths = tsconfig.compilerOptions?.paths ?? {};

const rules = Object.entries(paths).map(([alias, targets]) => ({
  alias,
  target: targets[0],
}));

export async function resolve(specifier, context, nextResolve) {
  for (const { alias, target } of rules) {
    if (alias.endsWith("/*")) {
      const prefix = alias.slice(0, -2);

      if (!specifier.startsWith(prefix)) continue;

      const suffix = specifier.slice(prefix.length);

      {
        let resolved = path.resolve(packageRoot, target.replace("*", suffix));

        if (!fs.existsSync(resolved)) {
          if (resolved.endsWith(".js")) {
            const tryTs = resolved.slice(0, -3) + ".ts";
            if (fs.existsSync(tryTs)) resolved = tryTs;
          }
        }

        return {
          url: pathToFileURL(resolved).href,
          shortCircuit: true,
        };
      }
    }

    if (specifier === alias) {
      let resolved = path.resolve(packageRoot, target);

      if (!fs.existsSync(resolved)) {
        if (resolved.endsWith(".js")) {
          const tryTs = resolved.slice(0, -3) + ".ts";
          if (fs.existsSync(tryTs)) resolved = tryTs;
        }
      }

      return {
        url: pathToFileURL(resolved).href,
        shortCircuit: true,
      };
    }
  }

  return nextResolve(specifier, context);
}
