/**
 * Thin client for the Python fairness worker. Same container, loopback, keep-alive.
 * Target p50 overhead: < 2ms vs. in-process call.
 */
import { Agent, request } from "undici";
import { config } from "../../config.js";
import { UpstreamError } from "../../lib/errors.js";
import type {
  FairnessReport,
  ProtectedAttributeKind,
} from "@nyaya/shared-types";

// Keep-alive persistent connection — no TCP handshake per call.
const agent = new Agent({
  keepAliveTimeout: 60_000,
  keepAliveMaxTimeout: 600_000,
  connections: 8,
  pipelining: 1,
});

export interface ProtectedAttributeSpec {
  column: string;
  kind: ProtectedAttributeKind;
  privileged_values: (string | number | boolean)[];
  unprivileged_values: (string | number | boolean)[];
}

export interface ComputeMetricsParams {
  datasetRef: string;
  targetColumn: string;
  positiveLabel: string | number | boolean;
  protectedAttributes: ProtectedAttributeSpec[];
  predictionsColumn?: string;
  intersectionalAxes?: string[];
  languageColumn?: string;
  pincodeColumn?: string;
  sampleLimit?: number;
}

export async function computeMetrics(params: ComputeMetricsParams): Promise<FairnessReport> {
  const body = {
    dataset_ref: params.datasetRef,
    target_column: params.targetColumn,
    positive_label: params.positiveLabel,
    protected_attributes: params.protectedAttributes,
    predictions_column: params.predictionsColumn,
    intersectional_axes: params.intersectionalAxes,
    language_column: params.languageColumn,
    pincode_column: params.pincodeColumn,
    sample_limit: params.sampleLimit,
  };
  const res = await request(`${config.FAIRNESS_SERVICE_URL}/v1/metrics`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    dispatcher: agent,
  });
  if (res.statusCode >= 400) {
    const text = await res.body.text();
    throw new UpstreamError("fairness", text);
  }
  const json = (await res.body.json()) as Record<string, unknown>;
  return normalize(json);
}

export async function healthCheck(): Promise<boolean> {
  try {
    const res = await request(`${config.FAIRNESS_SERVICE_URL}/health`, { dispatcher: agent });
    return res.statusCode === 200;
  } catch {
    return false;
  }
}

// Convert snake_case python response → camelCase TypeScript shape.
function normalize(raw: any): FairnessReport {
  const perAttribute: FairnessReport["perAttribute"] = {};
  for (const [k, v] of Object.entries(raw.per_attribute ?? {})) {
    const m = v as any;
    perAttribute[k] = {
      disparateImpact: m.disparate_impact,
      statisticalParityDifference: m.statistical_parity_difference,
      equalizedOddsDifference: m.equalized_odds_difference ?? undefined,
      equalOpportunityDifference: m.equal_opportunity_difference ?? undefined,
      averageOddsDifference: m.average_odds_difference ?? undefined,
      theilIndex: m.theil_index ?? undefined,
      baseRatePrivileged: m.base_rate_privileged,
      baseRateUnprivileged: m.base_rate_unprivileged,
      sampleSize: { privileged: m.sample_size_privileged, unprivileged: m.sample_size_unprivileged },
    };
  }
  return {
    perAttribute,
    intersectional: raw.intersectional
      ? {
          axes: raw.intersectional.axes,
          referenceGroup: raw.intersectional.reference_group,
          cells: (raw.intersectional.cells ?? []).map((c: any) => ({
            groups: c.groups,
            positiveRate: c.positive_rate,
            sampleSize: c.sample_size,
            disparateImpactVsReference: c.disparate_impact_vs_reference,
          })),
        }
      : undefined,
    proxies: (raw.proxies ?? []).map((p: any) => ({
      column: p.column,
      suspectedProxyFor: p.suspected_proxy_for,
      mutualInformation: p.mutual_information,
      normalizedMI: p.normalized_mi,
      evidence: p.evidence,
    })),
    languageConditional: raw.language_conditional?.map((l: any) => ({
      language: l.language,
      disparateImpact: l.disparate_impact,
      sampleSize: l.sample_size,
    })),
    computedAt: raw.computed_at,
    libraryVersions: raw.library_versions,
  };
}
