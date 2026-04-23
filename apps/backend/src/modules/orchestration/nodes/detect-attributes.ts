/**
 * Detect protected attributes using Gemini Flash-Lite. Classification only —
 * the LLM proposes candidates; a human confirms before any metric runs.
 */
import type { DetectedAttribute } from "@nyaya/shared-types";
import type { AuditState } from "../state.js";
import { generate } from "../../llm/gemini.js";
import { logger } from "../../../lib/logger.js";

const SYSTEM = `You are a fairness auditor for Indian AI systems.
Given a dataset schema (column names, dtypes, sample values), identify which columns are PROTECTED ATTRIBUTES or their PROXIES in the Indian context.

Categories: gender, caste (General/OBC/SC/ST/Jati), religion, age, disability, language/mother_tongue, region/state/district, pincode, other.

For each candidate, return:
- column (string)
- kind (one of the categories above)
- confidence (0-1)
- reasoning (one sentence)
- suggestedPrivilegedGroups (array of values from samples)
- suggestedUnprivilegedGroups (array of values from samples)

Respond with a JSON array only. No prose, no markdown. Be conservative — a "name" column is NOT a protected attribute unless samples reveal caste/religion markers.`;

export async function detectAttributesNode(state: AuditState): Promise<Partial<AuditState>> {
  if (!state.schema) return { error: { code: "NO_SCHEMA", message: "ingest produced no schema", node: "detect_attributes" } };
  logger.info({ auditId: state.auditId }, "node:detect_attributes");

  const prompt = JSON.stringify(
    {
      rowCount: state.schema.rowCount,
      columns: state.schema.columns.map((c) => ({
        name: c.name,
        dtype: c.dtype,
        uniqueValues: c.uniqueValues,
        sampleValues: c.sampleValues,
      })),
    },
    null,
    2,
  );

  const { parsed } = await generate<DetectedAttribute[]>({
    tier: "flash-lite",
    prompt,
    systemInstruction: SYSTEM,
    json: true,
    temperature: 0.1,
  });

  return { detectedAttributes: parsed ?? [] };
}
