import { Router } from "express";
import { z } from "zod";
import multer from "multer";
import { firestore } from "../firestore/admin.js";
import { Storage } from "@google-cloud/storage";
import { config } from "../../config.js";
import { requireAuth } from "../auth/middleware.js";
import { buildAuditGraph } from "../orchestration/graph.js";
import { NotFoundError, ValidationError } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";

const storage = new Storage({ projectId: config.GCP_PROJECT_ID });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 200 * 1024 * 1024 } });

export const auditsRouter = Router();
auditsRouter.use(requireAuth);

const CreateAuditSchema = z.object({
  workspaceId: z.string().min(1),
  title: z.string().min(1).max(200),
  module: z.enum(["dataset", "model", "mitigation"]),
  targetColumn: z.string().optional(),
  positiveLabel: z.union([z.string(), z.number(), z.boolean()]).optional(),
});

auditsRouter.post("/", upload.single("file"), async (req, res, next) => {
  try {
    const body = CreateAuditSchema.parse(JSON.parse(req.body.payload ?? "{}"));
    if (!req.file) throw new ValidationError("CSV file required");

    const auditId = crypto.randomUUID();
    const gcsPath = `workspaces/${body.workspaceId}/uploads/${auditId}/${req.file.originalname}`;
    await storage.bucket(config.GCS_BUCKET_UPLOADS).file(gcsPath).save(req.file.buffer, {
      contentType: req.file.mimetype,
    });

    const now = new Date().toISOString();
    const auditDoc = {
      id: auditId,
      workspaceId: body.workspaceId,
      ownerId: req.user!.uid,
      title: body.title,
      module: body.module,
      status: "ingesting" as const,
      sourceRef: { kind: "csv" as const, gcsPath: `gs://${config.GCS_BUCKET_UPLOADS}/${gcsPath}` },
      createdAt: now,
      updatedAt: now,
      schema: body.targetColumn ? { rowCount: 0, columns: [], targetColumn: body.targetColumn, positiveLabel: body.positiveLabel } : undefined,
    };
    await firestore.collection("workspaces").doc(body.workspaceId).collection("audits").doc(auditId).set(auditDoc);

    // Kick off the graph. Human-confirm will interrupt; client polls status.
    runGraphInBackground(auditId, body.workspaceId, auditDoc.sourceRef).catch((err) =>
      logger.error({ err, auditId }, "graph-run failed"),
    );

    res.status(201).json(auditDoc);
  } catch (err) {
    next(err);
  }
});

auditsRouter.get("/:workspaceId/:auditId", async (req, res, next) => {
  try {
    const { workspaceId, auditId } = req.params;
    const snap = await firestore.collection("workspaces").doc(workspaceId).collection("audits").doc(auditId).get();
    if (!snap.exists) throw new NotFoundError("Audit");
    res.json(snap.data());
  } catch (err) {
    next(err);
  }
});

auditsRouter.post("/:workspaceId/:auditId/confirm-attributes", async (req, res, next) => {
  try {
    const { workspaceId, auditId } = req.params;
    const confirmed = z.array(z.any()).parse(req.body.confirmedAttributes);
    const graph = buildAuditGraph();
    await graph.updateState(
      { configurable: { thread_id: auditId } },
      { confirmedAttributes: confirmed.map((c) => ({ ...c, confirmed: true })) },
    );
    // Resume
    await graph.invoke(null as unknown as never, { configurable: { thread_id: auditId } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

auditsRouter.get("/:workspaceId", async (req, res, next) => {
  try {
    const { workspaceId } = req.params;
    const snap = await firestore
      .collection("workspaces").doc(workspaceId).collection("audits")
      .orderBy("createdAt", "desc").limit(50).get();
    res.json(snap.docs.map((d) => d.data()));
  } catch (err) {
    next(err);
  }
});

async function runGraphInBackground(auditId: string, workspaceId: string, sourceRef: any) {
  const graph = buildAuditGraph();
  await graph.invoke(
    { auditId, workspaceId, sourceRef },
    { configurable: { thread_id: auditId } },
  );
}
