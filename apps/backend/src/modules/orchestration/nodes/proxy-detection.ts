/**
 * LLM-assisted proxy candidate suggestion. The MI math lives in Python;
 * Gemini only proposes which columns to *check*.
 */
import type { AuditState } from "../state.js";
import { generate } from "../../llm/gemini.js";

const SYSTEM = `Given a dataset schema, list up to 5 columns most likely to act as PROXIES for protected attributes in the Indian context.
Examples: pincode (region/caste), phone_area_code (region), surname (caste/religion), school_name (caste/region).
Respond with a JSON array of column names only. No prose.`;

export async function proxyDetectionNode(state: AuditState): Promise<Partial<AuditState>> {
  if (!state.schema) return {};
  const prompt = JSON.stringify({
    columns: state.schema.columns.map((c) => ({ name: c.name, dtype: c.dtype, sample: c.sampleValues })),
  });
  await generate<string[]>({
    tier: "flash",
    prompt,
    systemInstruction: SYSTEM,
    json: true,
    temperature: 0.1,
  });
  // The actual scan is already bundled into fairnessMetricsNode via pincodeColumn;
  // this node reserves space for richer LLM-guided scanning in future iterations.
  return {};
}
