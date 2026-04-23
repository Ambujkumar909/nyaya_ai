import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { config } from "../../config.js";

function init() {
  if (getApps().length) return;
  if (config.FIREBASE_EMULATOR) {
    process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8090";
    process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
    initializeApp({ projectId: config.GCP_PROJECT_ID });
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    initializeApp({ projectId: config.GCP_PROJECT_ID });
  } else {
    // Cloud Run application default credentials
    initializeApp({ projectId: config.GCP_PROJECT_ID });
  }
}

init();

export const firestore = getFirestore();
firestore.settings({ ignoreUndefinedProperties: true });

export const auth = getAuth();
