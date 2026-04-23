import { config } from "./config.js";
import { logger } from "./lib/logger.js";
import { createServer } from "./server.js";

const app = createServer();
const server = app.listen(config.API_PORT, () => {
  logger.info({ port: config.API_PORT, env: config.NODE_ENV }, "nyaya-backend listening");
});

// HTTP/2-style keep-alive tuning: matches Cloud Run front-end defaults.
server.keepAliveTimeout = 75_000;
server.headersTimeout = 80_000;

const shutdown = (sig: string) => {
  logger.info({ sig }, "shutting down");
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
