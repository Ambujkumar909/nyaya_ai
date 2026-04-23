/**
 * Gemini 2.5 Pro generates plain-English root cause + three ranked mitigation strategies.
 * Temperature pinned at 0.1 for consistency. Grounded strictly in the computed metrics.
 */
import type { RootCauseAnalysis } from "@nyaya/shared-types";
import type { AuditState } from "../state.js";
import { generate } from "../../llm/gemini.js";

const SYSTEM = `You are a senior fairness engineer. Given a computed fairness report, write:
1. A 2-3 sentence plain-English summary of what the data reveals.
2. A list of 2-4 likely causes (data collection bias, historical outcome bias, proxy leakage, sampling gap, label noise).
3. Exactly THREE mitigation strategies ranked 1 (best) to 3, each with:
   - title (short)
   - family (preprocessing | inprocessing | postprocessing | data-collection)
   - summary (2 sentences)
   - tradeoffs (one sentence on what you give up)
   - expectedImpact (one sentence quantifying expected DI improvement)
   - notebookTemplateId (one of: reweighing, disparate-impact-remover, adversarial-debias, equalized-odds-postprocess, resample-collection)

Respond with strict JSON: { "summary": ..., "likelyCauses": [...], "strategies": [...] }. No prose outside JSON.
Ground every claim in the numbers. Do NOT invent causes that aren't supported by the report.`;

export async function rootCauseNode(state: AuditState): Promise<Partial<AuditState>> {
  if (!state.fairnessReport) return {};
  const prompt = JSON.stringify(state.fairnessReport, null, 2);
  const { parsed } = await generate<Omit<RootCauseAnalysis, "generatedBy">>({
    tier: "pro",
    prompt,
    systemInstruction: SYSTEM,
    json: true,
    temperature: 0.1,
    maxOutputTokens: 4096,
  });
  if (!parsed) return { error: { code: "LLM_PARSE", message: "root-cause returned invalid JSON", node: "root_cause" } };
  return {
    rootCause: {
      ...parsed,
      generatedBy: "gemini-2.5-pro",
    },
  };
}
