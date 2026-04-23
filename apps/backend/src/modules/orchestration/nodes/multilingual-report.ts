/**
 * Translate executive summary + recommendations into en/hi/ta/bn.
 * Flash is fast enough for parallel translation.
 */
import type { Language, MultilingualReport } from "@nyaya/shared-types";
import type { AuditState } from "../state.js";
import { generate } from "../../llm/gemini.js";

const LANGS: Language[] = ["en", "hi", "ta", "bn"];
const LANG_NAMES: Record<Language, string> = {
  en: "English",
  hi: "Hindi (Devanagari script)",
  ta: "Tamil",
  bn: "Bengali",
};

export async function multilingualReportNode(state: AuditState): Promise<Partial<AuditState>> {
  if (!state.rootCause || !state.fairnessReport) return {};

  const results = await Promise.all(
    LANGS.map((lang) => translateOne(state, lang)),
  );
  const map: Partial<Record<Language, MultilingualReport>> = {};
  for (const r of results) map[r.language] = r;
  return { multilingualReports: map };
}

async function translateOne(state: AuditState, lang: Language): Promise<MultilingualReport> {
  if (lang === "en") {
    return {
      language: "en",
      executiveSummary: state.rootCause!.summary,
      keyFindings: state.rootCause!.likelyCauses,
      recommendations: state.rootCause!.strategies.map((s) => `${s.title}: ${s.summary}`),
    };
  }
  const prompt = JSON.stringify({
    summary: state.rootCause!.summary,
    likelyCauses: state.rootCause!.likelyCauses,
    recommendations: state.rootCause!.strategies.map((s) => `${s.title}: ${s.summary}`),
  });
  const { parsed } = await generate<MultilingualReport>({
    tier: "flash",
    prompt,
    systemInstruction: `Translate the following JSON into ${LANG_NAMES[lang]}. Return strict JSON with keys: executiveSummary (string), keyFindings (string[]), recommendations (string[]). Preserve technical terms like "disparate impact" in English in parentheses after the translated term.`,
    json: true,
    temperature: 0.2,
  });
  return {
    language: lang,
    executiveSummary: parsed?.executiveSummary ?? "",
    keyFindings: parsed?.keyFindings ?? [],
    recommendations: parsed?.recommendations ?? [],
  };
}
