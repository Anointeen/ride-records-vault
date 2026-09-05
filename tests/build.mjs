import { build } from "rolldown";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const out = path.join(here, ".build");

/**
 * Bundles one app module for testing, with chosen imports redirected to stubs.
 *
 * Uses the rolldown that already ships with Vite, so the test suite adds no
 * dependency of its own. Modules are bundled rather than imported directly
 * because the app uses the `@/` path alias and TypeScript throughout.
 *
 * @param entry app-relative entry, e.g. "src/lib/passport-share.server.ts"
 * @param stubs map of import specifier (or substring) -> stub file in tests/stubs
 */
export async function bundle(entry, stubs = {}) {
  const name = path.basename(entry).replace(/\.[cm]?tsx?$/, "") + ".mjs";
  const file = path.join(out, name);
  await build({
    input: path.join(root, entry),
    output: { file, format: "esm" },
    plugins: [
      {
        name: "test-stubs",
        resolveId(source) {
          for (const [match, stub] of Object.entries(stubs)) {
            if (source === match || source.includes(match)) {
              return path.join(here, "stubs", stub);
            }
          }
          return null;
        },
        // Vite replaces import.meta.env at build time; plain Node has none.
        transform(code) {
          return code.includes("import.meta.env.DEV")
            ? { code: code.split("import.meta.env.DEV").join("false") }
            : null;
        },
      },
    ],
  });
  return import(pathToFileURL(file).href);
}

export const projectRoot = root;
