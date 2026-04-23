import type {
  Audit,
  ConfirmedAttribute,
  DatasetSchema,
  DetectedAttribute,
  FairnessReport,
  Language,
  MultilingualReport,
  RootCauseAnalysis,
} from "@nyaya/shared-types";

/** Full LangGraph state. Each node returns a partial — LangGraph merges. */
export interface AuditState {
  auditId: string;
  workspaceId: string;
  sourceRef: Audit["sourceRef"];
  schema?: DatasetSchema;
  detectedAttributes?: DetectedAttribute[];
  confirmedAttributes?: ConfirmedAttribute[];
  fairnessReport?: FairnessReport;
  rootCause?: RootCauseAnalysis;
  multilingualReports?: Partial<Record<Language, MultilingualReport>>;
  error?: { code: string; message: string; node?: string };
}

export const initialState = (
  auditId: string,
  workspaceId: string,
  sourceRef: Audit["sourceRef"],
): AuditState => ({ auditId, workspaceId, sourceRef });
