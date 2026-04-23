import { createReadStream, statSync } from "node:fs";
import { parse } from "csv-parse/sync";
import type { ColumnSchema, DatasetSchema } from "@nyaya/shared-types";
import type { AuditState } from "../state.js";
import { logger } from "../../../lib/logger.js";

const SNIFF_BYTES = 2_000_000;

export async function ingestNode(state: AuditState): Promise<Partial<AuditState>> {
  const { sourceRef } = state;
  logger.info({ auditId: state.auditId, kind: sourceRef.kind }, "node:ingest");

  if (sourceRef.kind === "csv") {
    const localPath = (sourceRef as { kind: "csv"; localPath: string }).localPath;
    return { schema: await sniffCsv(localPath) };
  }
  return { schema: { rowCount: 0, columns: [] } };
}

async function sniffCsv(localPath: string): Promise<DatasetSchema> {
  const totalBytes = statSync(localPath).size;
  const buf = await readChunk(localPath, Math.min(SNIFF_BYTES, totalBytes));
  const rows = parse(buf.toString("utf8"), {
    columns: true,
    skip_empty_lines: true,
    relax_quotes: true,
    to: 5_000,
  }) as Record<string, string>[];
  const headers = Object.keys(rows[0] ?? {});
  const avgRowBytes = buf.length / Math.max(rows.length, 1);
  const estimatedRows = totalBytes
    ? Math.max(rows.length, Math.floor(totalBytes / avgRowBytes))
    : rows.length;

  const columns: ColumnSchema[] = headers.map((h) => profileColumn(h, rows));
  return { rowCount: estimatedRows, columns };
}

function readChunk(path: string, bytes: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const stream = createReadStream(path, { start: 0, end: bytes - 1 });
    const chunks: Buffer[] = [];
    stream.on("data", (c: Buffer | string) => {
      chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
    });
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

function profileColumn(name: string, rows: Record<string, string>[]): ColumnSchema {
  const values = rows
    .map((r) => r[name])
    .filter((v): v is string => v !== undefined && v !== "");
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
