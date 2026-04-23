// Types shared between apps/web, apps/api, and consumed by services/fairness via schema parity.
// Keep in sync with services/fairness/app/schemas.py.

export type AuditStatus =
  | "created"
  | "ingesting"
  | "detecting_attributes"
  | "awaiting_confirmation"
  | "computing_metrics"
  | "analyzing"
  | "translating"
  | "complete"
  | "failed";

export type Language = "en" | "hi" | "ta" | "bn";

export type ProtectedAttributeKind =
  | "gender"
  | "caste"
  | "religion"
  | "age"
  | "disability"
  | "language"
  | "region"
  | "pincode"
  | "other";

export interface ColumnSchema {
  name: string;
  dtype: "int" | "float" | "string" | "bool" | "categorical";
  uniqueValues?: number;
  sampleValues?: (string | number | boolean)[];
  nullFraction?: number;
}

export interface DatasetSchema {
  rowCount: number;
  columns: ColumnSchema[];
  targetColumn?: string;
  positiveLabel?: string | number | boolean;
}

export interface DetectedAttribute {
  column: string;
  kind: ProtectedAttributeKind;
  confidence: number; // 0-1
  reasoning: string;
  suggestedPrivilegedGroups: (string | number)[];
  suggestedUnprivilegedGroups: (string | number)[];
}

export interface ConfirmedAttribute extends DetectedAttribute {
  confirmed: true;
  // user may override detected groupings
}

export interface CoreFairnessMetrics {
  disparateImpact: number; // ideal = 1.0, 80% rule threshold = 0.8
  statisticalParityDifference: number;
  equalizedOddsDifference?: number;
  equalOpportunityDifference?: number;
  averageOddsDifference?: number;
  theilIndex?: number;
  baseRatePrivileged: number;
  baseRateUnprivileged: number;
  sampleSize: { privileged: number; unprivileged: number };
}

export interface IntersectionalCell {
  groups: Record<string, string | number>; // e.g. { gender: "Female", caste: "SC" }
  positiveRate: number;
  sampleSize: number;
  disparateImpactVsReference: number;
}

export interface IntersectionalResult {
  axes: string[]; // e.g. ["gender", "caste"]
  referenceGroup: Record<string, string | number>;
  cells: IntersectionalCell[];
}

export interface ProxyDetectionResult {
  column: string;
  suspectedProxyFor: ProtectedAttributeKind;
  mutualInformation: number;
  normalizedMI: number; // 0-1
  evidence: string;
}

export interface LanguageConditionalDisparity {
  language: string;
  disparateImpact: number;
  sampleSize: number;
}

export interface FairnessReport {
  perAttribute: Record<string, CoreFairnessMetrics>;
  intersectional?: IntersectionalResult;
  proxies: ProxyDetectionResult[];
  languageConditional?: LanguageConditionalDisparity[];
  computedAt: string;
  libraryVersions: { aif360: string; fairlearn: string; nyaya: string };
}

export interface MitigationStrategy {
  rank: 1 | 2 | 3;
  title: string;
  family: "preprocessing" | "inprocessing" | "postprocessing" | "data-collection";
  summary: string;
  tradeoffs: string;
  expectedImpact: string;
  notebookTemplateId: string;
}

export interface RootCauseAnalysis {
  summary: string;
  likelyCauses: string[];
  strategies: MitigationStrategy[];
  generatedBy: "gemini-2.5-pro";
}

export interface MultilingualReport {
  language: Language;
  executiveSummary: string;
  keyFindings: string[];
  recommendations: string[];
}

export interface Audit {
  id: string;
  workspaceId: string;
  ownerId: string;
  title: string;
  module: "dataset" | "model" | "mitigation";
  status: AuditStatus;
  sourceRef: { kind: "csv"; gcsPath: string } | { kind: "bigquery"; tableRef: string } | { kind: "endpoint"; url: string };
  schema?: DatasetSchema;
  detectedAttributes?: DetectedAttribute[];
  confirmedAttributes?: ConfirmedAttribute[];
  fairnessReport?: FairnessReport;
  rootCause?: RootCauseAnalysis;
  multilingualReports?: Partial<Record<Language, MultilingualReport>>;
  error?: { code: string; message: string; node?: string };
  createdAt: string;
  updatedAt: string;
}
