ARG NODE_VERSION=24.22.3-slim
ARG BUN_VERSION=1.4.4

# -----------------------------
# Base (Bun for dependency + build work)
# -----------------------------
FROM oven/bun:${BUN_VERSION} AS build-base
WORKDIR /repo

# -----------------------------
# Dependencies
# -----------------------------
FROM build-base AS deps

COPY package.json bun.lock ./
COPY apps/web/package.json apps/web/package.json
COPY packages/core/package.json packages/core/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/logger/package.json packages/logger/package.json
COPY packages/storage/package.json packages/storage/package.json
COPY packages/queue/package.json packages/queue/package.json

RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

# -----------------------------
# One-shot migration runner
# -----------------------------
FROM deps AS migrate
WORKDIR /repo

COPY tsconfig.json tsconfig.base.json ./
COPY packages/db packages/db

RUN bun run --filter @insertscout/db build

CMD ["bun", "run", "--filter", "@insertscout/db", "db:migrate"]

# -----------------------------
# Build
# -----------------------------
FROM build-base AS builder
ARG SKIP_DB_INIT
ENV SKIP_DB_INIT=$SKIP_DB_INIT

COPY --from=deps /repo/ ./
COPY package.json bun.lock tsconfig.json tsconfig.base.json ./
COPY apps/web apps/web
COPY packages/core packages/core
COPY packages/db packages/db
COPY packages/logger packages/logger
COPY packages/storage packages/storage
COPY packages/queue packages/queue

RUN bun run --filter @insertscout/db build \
 && bun run --filter @insertscout/storage build \
 && bun run --filter @insertscout/queue build \
 && bun run --filter @insertscout/logger build \
 && bun run --filter @insertscout/core build \
 && bun run --filter @insertscout/web build

# -----------------------------
# Runtime (Node)
# -----------------------------
FROM node:${NODE_VERSION} AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN useradd --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nextjs /repo/apps/web/.next/standalone/ ./
COPY --from=builder --chown=nextjs:nextjs /repo/apps/web/public ./apps/web/public
COPY --from=builder --chown=nextjs:nextjs /repo/apps/web/.next/static ./apps/web/.next/static
COPY --chown=nextjs:nextjs apps/web/bootstrap/checkvars.sh ./apps/web/checkvars.sh

RUN chmod +x /app/apps/web/checkvars.sh

USER nextjs
EXPOSE 3000

ENTRYPOINT ["/app/apps/web/checkvars.sh"]
CMD ["node", "/app/apps/web/server.js"]
