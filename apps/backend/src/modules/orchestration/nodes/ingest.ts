import { Storage } from "@google-cloud/storage";
import { parse } from "csv-parse/sync";
import type { ColumnSchema, DatasetSchema } from "@nyaya/shared-types";
import type { AuditState } from "../state.js";
import { config } from "../../../config.js";
import { logger } from "../../../lib/logger.js";

const storage = new Storage({ projectId: config.GCP_PROJECT_ID });

export async function ingestNode(state: AuditState): Promise<Partial<AuditState>> {
  const { sourceRef } = state;
  logger.info({ auditId: state.auditId, kind: sourceRef.kind }, "node:ingest");

  if (sourceRef.kind === "csv") {
    return { schema: await sniffCsv(sourceRef.gcsPath) };
  }
  if (sourceRef.kind === "bigquery") {
    return { schema: await sniffBigQuery(sourceRef.tableRef) };
  }
  return { schema: { rowCount: 0, columns: [] } };
}

async function sniffCsv(gcsPath: string): Promise<DatasetSchema> {
  const [bucket, ...keyParts] = gcsPath.replace(/^gs:\/\//, "").split("/");
  const file = storage.bucket(bucket!).file(keyParts.join("/"));
  // Pull the first ~2 MB to infer schema without loading the whole file.
  const [buf] = await file.download({ start: 0, end: 2_000_000 });
  const rows = parse(buf.toString("utf8"), {
    columns: true,
    skip_empty_lines: true,
    relax_quotes: true,
    to: 5_000,
  }) as Record<string, string>[];
  const headers = Object.keys(rows[0] ?? {});
  const [meta] = await file.getMetadata();
  // Rough row estimate = totalBytes / avgRowBytes from sample
  const avgRowBytes = buf.length / Math.max(rows.length, 1);
  const estimatedRows = meta.size ? Math.max(rows.length, Math.floor(Number(meta.size) / avgRowBytes)) : rows.length;

  const columns: ColumnSchema[] = headers.map((h) => profileColumn(h, rows));
  return { rowCount: estimatedRows, columns };
}

async function sniffBigQuery(tableRef: string): Promise<DatasetSchema> {
  // Thin stub — real impl queries INFORMATION_SCHEMA.COLUMNS + COUNT(*).
  return { rowCount: 0, columns: [] as ColumnSchema[] };
}

function profileColumn(name: string, rows: Record<string, string>[]): ColumnSchema {
  const values = rows.map((r) => r[name]).filter((v) => v !== undefined && v !== "");
  const unique = new Set(values);
  const numeric = values.every((v) => !isNaN(Number(v)) && v.trim() !== "");
  const dtype: ColumnSchema["dtype"] =
    unique.size <= 20 ? "categorical" : numeric ? "float" : "string";
  return {
    name,
    dtype,
    uniqueValues: unique.size,
    sampleValues: Array.from(unique).slice(0, 10),
    nullFraction: (rows.length - values.length) / Math.max(rows.length, 1),
  };
}
