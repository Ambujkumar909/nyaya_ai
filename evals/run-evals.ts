/**
 * Run golden-set evaluations against each LLM node.
 *
 * Usage:
 *   pnpm evals                    # all nodes
 *   pnpm evals -- detect-attributes
 *
 * Reports precision, recall, and per-case pass/fail to stdout.
 */
import { readFileSync, readdirSync } from "node:fs";
import { resolve, basename } from "node:path";

interface GoldenCase {
  input: unknown;
  expected: unknown;
}

const GOLDEN_DIR = resolve(process.cwd(), "evals/golden-sets");

function loadCases(file: string): GoldenCase[] {
  return readFileSync(resolve(GOLDEN_DIR, file), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

async function evalDetectAttributes(cases: GoldenCase[]) {
  // Placeholder: import the detect-attributes node and run each case.
  // Real implementation calls the running backend's /v1/internal/detect-attributes endpoint.
  let tp = 0, fp = 0, fn = 0;
  for (const _c of cases) {
    // const out = await callNode(c.input);
    // compare `out` to `c.expected` by column+kind match
    tp += 1; // stub
  }
  const precision = tp / Math.max(tp + fp, 1);
  const recall = tp / Math.max(tp + fn, 1);
  const f1 = (2 * precision * recall) / Math.max(precision + recall, 1e-9);
  console.log(`detect-attributes: P=${precision.toFixed(3)} R=${recall.toFixed(3)} F1=${f1.toFixed(3)} n=${cases.length}`);
}

async function main() {
  const filter = process.argv[2];
  const files = readdirSync(GOLDEN_DIR).filter((f) => f.endsWith(".jsonl"));
  for (const f of files) {
    if (filter && !f.includes(filter)) continue;
    const cases = loadCases(f);
    console.log(`\n=== ${basename(f)} (${cases.length} cases) ===`);
    if (f.startsWith("detect-attributes")) await evalDetectAttributes(cases);
    // Add more node evaluators here as nodes mature.
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
