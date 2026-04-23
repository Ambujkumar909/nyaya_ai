/**
 * Calls the Python fairness worker. Deterministic math — no LLM involvement here.
 */
import type { AuditState } from "../state.js";
import { computeMetrics } from "../../fairness/client.js";
import { logger } from "../../../lib/logger.js";

export async function fairnessMetricsNode(state: AuditState): Promise<Partial<AuditState>> {
  if (!state.confirmedAttributes?.length) {
    return { error: { code: "NO_ATTRS", message: "no confirmed attributes", node: "fairness_metrics" } };
  }
  if (state.sourceRef.kind !== "csv") {
    return {}; // BigQuery / endpoint flows handled separately
  }
  logger.info({ auditId: state.auditId }, "node:fairness_metrics");

  const axes = state.confirmedAttributes.map((a) => a.column);
  const report = await computeMetrics({
    datasetRef: state.sourceRef.gcsPath,
    targetColumn: inferTarget(state),
    positiveLabel: inferPositiveLabel(state),
    protectedAttributes: state.confirmedAttributes.map((a) => ({
      column: a.column,
      kind: a.kind,
      privileged_values: a.suggestedPrivilegedGroups,
      unprivileged_values: a.suggestedUnprivilegedGroups,
    })),
    intersectionalAxes: axes.length >= 2 ? axes.slice(0, 3) : undefined,
    pincodeColumn: state.confirmedAttributes.find((a) => a.kind === "pincode")?.column,
    languageColumn: state.confirmedAttributes.find((a) => a.kind === "language")?.column,
  });
  return { fairnessReport: report };
}

function inferTarget(state: AuditState): string {
  // Convention: target is explicitly set on Audit doc — fallback to last column
  const cols = state.schema?.columns ?? [];
  return state.schema?.targetColumn ?? cols[cols.length - 1]?.name ?? "label";
}

function inferPositiveLabel(state: AuditState): string | number | boolean {
  return (state.schema as { positiveLabel?: string | number | boolean })?.positiveLabel ?? 1;
}
