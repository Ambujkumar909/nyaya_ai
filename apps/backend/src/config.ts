import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().default(8080),
  FAIRNESS_SERVICE_URL: z.string().url().default("http://127.0.0.1:8081"),

  DATA_DIR: z.string().default("./data"),

  FIREBASE_PROJECT_ID: z.string().default(""),
  GOOGLE_APPLICATION_CREDENTIALS: z.string().default("./serviceAccount.json"),
  FIREBASE_EMULATOR: z.coerce.boolean().default(false),

  GEMINI_API_KEY: z.string().default(""),
  GEMINI_MODEL_PRO: z.string().default("gemini-2.5-pro"),
  GEMINI_MODEL_FLASH: z.string().default("gemini-2.5-flash"),
  GEMINI_MODEL_FLASH_LITE: z.string().default("gemini-2.5-flash-lite"),

  LOG_LEVEL: z.string().default("info"),
});

export const config = schema.parse(process.env);
export type Config = typeof config;
