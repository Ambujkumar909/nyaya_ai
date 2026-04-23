import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().default(8080),
  FAIRNESS_SERVICE_URL: z.string().url().default("http://127.0.0.1:8081"),

  GCP_PROJECT_ID: z.string().default("nyaya-ai"),
  GCP_REGION: z.string().default("asia-south1"),
  VERTEX_LOCATION: z.string().default("asia-south1"),

  GEMINI_MODEL_PRO: z.string().default("gemini-2.5-pro"),
  GEMINI_MODEL_FLASH: z.string().default("gemini-2.5-flash"),
  GEMINI_MODEL_FLASH_LITE: z.string().default("gemini-2.5-flash-lite"),

  GCS_BUCKET_UPLOADS: z.string().default("nyaya-ai-uploads"),
  BIGQUERY_DATASET: z.string().default("nyaya_audits"),

  FIREBASE_EMULATOR: z.coerce.boolean().default(false),
});

export const config = schema.parse(process.env);
export type Config = typeof config;
