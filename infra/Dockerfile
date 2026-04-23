# ─── Multi-stage: one container ships Node backend + Python fairness worker ───

# 1. Build the backend (TypeScript → JS)
FROM node:20-slim AS backend-build
WORKDIR /app
RUN corepack enable
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* tsconfig.base.json ./
COPY packages packages
COPY apps/backend apps/backend
RUN pnpm install --frozen-lockfile=false
RUN pnpm --filter @nyaya/backend build

# 2. Final runtime: Python base (fatter than node-slim, but we need numpy/scipy)
FROM python:3.11-slim AS runtime

# Node 20 (for the backend)
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl ca-certificates supervisor \
  && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
  && apt-get install -y nodejs \
  && apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Python fairness worker
COPY workers/fairness/requirements.txt /app/workers/fairness/requirements.txt
RUN pip install --no-cache-dir -r /app/workers/fairness/requirements.txt
COPY workers/fairness /app/workers/fairness

# Node backend (prebuilt)
COPY --from=backend-build /app/apps/backend/dist /app/apps/backend/dist
COPY --from=backend-build /app/apps/backend/package.json /app/apps/backend/package.json
COPY --from=backend-build /app/apps/backend/node_modules /app/apps/backend/node_modules
COPY --from=backend-build /app/packages /app/packages

# Supervisor runs both processes; health check on :8080
COPY infra/supervisord.conf /etc/supervisor/conf.d/supervisord.conf

ENV PORT=8080 \
    API_PORT=8080 \
    FAIRNESS_SERVICE_URL=http://127.0.0.1:8081 \
    PYTHONUNBUFFERED=1 \
    NODE_ENV=production

EXPOSE 8080
CMD ["/usr/bin/supervisord", "-c", "/etc/supervisor/conf.d/supervisord.conf"]
