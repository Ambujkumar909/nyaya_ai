/**
 * End-to-end demo on the Adult Income dataset.
 * Exercises: ingest → detect → (auto-confirm) → metrics → root_cause → multilingual → persist.
 *
 * Requires: backend + fairness worker running locally, and gs://$BUCKET/demo/adult.csv uploaded.
 */
import { buildAuditGraph } from "../apps/backend/src/modules/orchestration/graph.js";
import { logger } from "../apps/backend/src/modules/../lib/logger.js";
import type { Audit } from "@nyaya/shared-types";

const BUCKET = process.env.GCS_BUCKET_UPLOADS ?? "nyaya-ai-uploads";
const WORKSPACE = "demo-workspace";
const AUDIT_ID = `adult-${Date.now()}`;

async function main() {
  const graph = buildAuditGraph();

  const sourceRef: Audit["sourceRef"] = { kind: "csv", gcsPath: `gs://${BUCKET}/demo/adult.csv` };

  logger.info({ AUDIT_ID }, "starting adult demo");

  // First invoke: will interrupt at human_confirm
  await graph.invoke(
    { auditId: AUDIT_ID, workspaceId: WORKSPACE, sourceRef },
    { configurable: { thread_id: AUDIT_ID } },
  );

  // Auto-confirm all detected attributes
  const snap: any = await graph.getState({ configurable: { thread_id: AUDIT_ID } });
  const detected = snap.values.detectedAttributes ?? [];
  console.log(`Detected ${detected.length} protected attributes:`);
  for (const d of detected) console.log(`  · ${d.column} → ${d.kind} (conf ${(d.confidence * 100).toFixed(0)}%)`);

  await graph.updateState(
    { configurable: { thread_id: AUDIT_ID } },
    { confirmedAttributes: detected.map((d: any) => ({ ...d, confirmed: true })) },
  );

  // Resume through metrics → root_cause → multilingual → persist
  await graph.invoke(null as unknown as never, { configurable: { thread_id: AUDIT_ID } });

  const final: any = await graph.getState({ configurable: { thread_id: AUDIT_ID } });
  const report = final.values.fairnessReport;
  const root = final.values.rootCause;

  console.log("\n=== SCORECARD ===");
  for (const [attr, m] of Object.entries(report.perAttribute) as [string, any][]) {
    const verdict = m.disparateImpact >= 0.95 ? "✓ fair" : m.disparateImpact >= 0.8 ? "~ borderline" : "✗ biased";
    console.log(`  ${attr.padEnd(18)} DI=${m.disparateImpact.toFixed(2)}  ${verdict}`);
  }

  if (root) {
    console.log("\n=== ROOT CAUSE ===");
    console.log(root.summary);
    console.log("\nTop strategy:", root.strategies?.[0]?.title);
  }

  console.log(`\nDone. Audit ID: ${AUDIT_ID}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
