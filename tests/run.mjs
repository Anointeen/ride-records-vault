/**
 * Minimal test runner for the passport suite.
 *
 * Deliberately dependency-free: it uses the rolldown that already ships with
 * Vite to bundle the modules under test, so `npm test` adds nothing to
 * package.json's dependency tree.
 *
 *   node tests/run.mjs            all suites
 *   node tests/run.mjs passport   only suites whose filename matches
 */
import { readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const filter = process.argv[2] ?? "";

let passed = 0;
let failed = 0;
const failures = [];

const check = (name, condition, detail = "") => {
  if (condition) {
    passed++;
    console.log(`    ✓ ${name}`);
  } else {
    failed++;
    failures.push(name);
    console.log(`    ✗ ${name}${detail ? `  — ${detail}` : ""}`);
  }
};
const section = (title) => console.log(`\n  ${title}`);

rmSync(path.join(here, ".build"), { recursive: true, force: true });

const suites = readdirSync(here)
  .filter((f) => f.endsWith(".test.mjs"))
  .filter((f) => f.includes(filter))
  .sort();

for (const suite of suites) {
  console.log(`\n▸ ${suite}`);
  const mod = await import(pathToFileURL(path.join(here, suite)).href);
  try {
    await mod.default({ check, section });
  } catch (err) {
    failed++;
    failures.push(`${suite} threw`);
    console.log(`    ✗ suite threw: ${err?.message ?? err}`);
  }
}

console.log(
  `\n${failed === 0 ? "ALL PASS" : "FAILURES"} — ${passed} passed, ${failed} failed` +
    (failures.length ? `\n  ${failures.join("\n  ")}` : ""),
);
process.exit(failed === 0 ? 0 : 1);
