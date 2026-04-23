/**
 * LangGraph pipeline:
 *   ingest → detect_attributes → human_confirm [interrupt]
 *         → parallel { fairness_metrics, proxy_detection }
 *         → root_cause → multilingual_report → persist
 */
import { END, START, StateGraph, Annotation } from "@langchain/langgraph";
import type { AuditState } from "./state.js";
import { ingestNode } from "./nodes/ingest.js";
import { detectAttributesNode } from "./nodes/detect-attributes.js";
import { humanConfirmNode } from "./nodes/human-confirm.js";
import { fairnessMetricsNode } from "./nodes/fairness-metrics.js";
import { proxyDetectionNode } from "./nodes/proxy-detection.js";
import { rootCauseNode } from "./nodes/root-cause.js";
import { multilingualReportNode } from "./nodes/multilingual-report.js";
import { persistNode } from "./nodes/persist.js";
import { FirestoreCheckpointer } from "../firestore/checkpointer.js";

const State = Annotation.Root({
  auditId: Annotation<string>(),
  workspaceId: Annotation<string>(),
  sourceRef: Annotation<AuditState["sourceRef"]>(),
  schema: Annotation<AuditState["schema"]>(),
  detectedAttributes: Annotation<AuditState["detectedAttributes"]>(),
  confirmedAttributes: Annotation<AuditState["confirmedAttributes"]>(),
  fairnessReport: Annotation<AuditState["fairnessReport"]>(),
  rootCause: Annotation<AuditState["rootCause"]>(),
  multilingualReports: Annotation<AuditState["multilingualReports"]>(),
  error: Annotation<AuditState["error"]>(),
});

export function buildAuditGraph() {
  const graph = new StateGraph(State)
    .addNode("ingest", ingestNode)
    .addNode("detect_attributes", detectAttributesNode)
    .addNode("human_confirm", humanConfirmNode)
    .addNode("fairness_metrics", fairnessMetricsNode)
    .addNode("proxy_detection", proxyDetectionNode)
    .addNode("root_cause", rootCauseNode)
    .addNode("multilingual_report", multilingualReportNode)
    .addNode("persist", persistNode)
    .addEdge(START, "ingest")
    .addEdge("ingest", "detect_attributes")
    .addEdge("detect_attributes", "human_confirm")
    // parallel fan-out after confirmation
    .addEdge("human_confirm", "fairness_metrics")
    .addEdge("human_confirm", "proxy_detection")
    // fan-in: both must complete before root_cause
    .addEdge("fairness_metrics", "root_cause")
    .addEdge("proxy_detection", "root_cause")
    .addEdge("root_cause", "multilingual_report")
    .addEdge("multilingual_report", "persist")
    .addEdge("persist", END);

  return graph.compile({ checkpointer: new FirestoreCheckpointer() });
}

export type CompiledAuditGraph = ReturnType<typeof buildAuditGraph>;
