/**
 * Firebase Admin init — Auth + Firestore only (Spark / free plan).
 * No Cloud Storage, no BigQuery, no Vertex. Uploads live on local disk.
 */
import { cert, getApps, initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { config } from "../../config.js";
import { logger } from "../../lib/logger.js";

function loadCredential() {
  const path = resolve(config.GOOGLE_APPLICATION_CREDENTIALS);
  if (existsSync(path)) {
    const json = JSON.parse(readFileSync(path, "utf8"));
    logger.info({ projectId: json.project_id }, "firebase: using service account");
    return cert(json);
  }
  logger.warn("firebase: serviceAccount.json missing — falling back to ADC");
  return applicationDefault();
}

if (!getApps().length) {
  initializeApp({
    credential: loadCredential(),
    projectId: config.FIREBASE_PROJECT_ID || undefined,
  });
}

export const auth = getAuth();
export const firestore = getFirestore();

firestore.settings({ ignoreUndefinedProperties: true });
