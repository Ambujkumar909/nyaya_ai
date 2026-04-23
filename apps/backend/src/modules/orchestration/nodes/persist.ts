import type { AuditState } from "../state.js";
import { firestore } from "../../firestore/admin.js";

export async function persistNode(state: AuditState): Promise<Partial<AuditState>> {
  const ref = firestore
    .collection("workspaces")
    .doc(state.workspaceId)
    .collection("audits")
    .doc(state.auditId);
  await ref.set(
    {
      schema: state.schema,
      detectedAttributes: state.detectedAttributes,
      confirmedAttributes: state.confirmedAttributes,
      fairnessReport: state.fairnessReport,
      rootCause: state.rootCause,
      multilingualReports: state.multilingualReports,
      status: state.error ? "failed" : "complete",
      error: state.error,
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  );
  return {};
}
