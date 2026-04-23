import express, { type Application, type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import { pinoHttp } from "pino-http";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";
import { AppError } from "./lib/errors.js";
import { auditsRouter } from "./modules/audits/routes.js";
import { healthCheck } from "./modules/fairness/client.js";

export function createServer(): Application {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(compression());
  app.use(cors({ origin: true, credentials: true }));
  app.use(pinoHttp({ logger }));
  app.use(express.json({ limit: "10mb" }));

  app.get("/health", async (_req, res) => {
    const fairnessOk = await healthCheck();
    res.json({
      status: fairnessOk ? "ok" : "degraded",
      services: { fairness: fairnessOk ? "ok" : "down" },
      uptime: process.uptime(),
    });
  });

  app.use("/v1/audits", auditsRouter);

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      logger.warn({ code: err.code, msg: err.message, cause: err.cause }, "app error");
      return res.status(err.status).json({ error: { code: err.code, message: err.message } });
    }
    logger.error({ err }, "unhandled error");
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error" } });
  });

  return app;
}
