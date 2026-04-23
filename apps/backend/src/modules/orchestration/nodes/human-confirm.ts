/**
 * Interrupt node. Graph pauses here until the user POSTs confirmed attributes.
 * LangGraph resumes from the Firestore checkpoint once state.confirmedAttributes is populated.
 */
import type { AuditState } from "../state.js";
import { NodeInterrupt } from "@langchain/langgraph";

export async function humanConfirmNode(state: AuditState): Promise<Partial<AuditState>> {
  if (state.confirmedAttributes?.length) {
    return { confirmedAttributes: state.confirmedAttributes };
  }
  throw new NodeInterrupt(
    `Awaiting human confirmation of ${state.detectedAttributes?.length ?? 0} detected attributes for audit ${state.auditId}`,
  );
}
