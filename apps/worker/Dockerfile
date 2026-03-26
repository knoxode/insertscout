ARG NODE_VERSION=24.13.0-slim

FROM node:${NODE_VERSION} AS base
WORKDIR /repo

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN corepack enable

# -----------------------------
# Build
# -----------------------------
FROM base AS builder

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json tsconfig.base.json ./
COPY apps/worker apps/worker
COPY packages/core packages/core
COPY packages/db packages/db
COPY packages/storage packages/storage
COPY packages/queue packages/queue

RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --frozen-lockfile

RUN pnpm --filter @insertscout/core build \
 && pnpm --filter @insertscout/db build \
 && pnpm --filter @insertscout/storage build \
 && pnpm --filter @insertscout/queue build \
 && pnpm --filter @insertscout/worker build

# -----------------------------
# Runtime
# -----------------------------
FROM node:${NODE_VERSION} AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN corepack enable \
 && useradd --system --uid 1001 worker

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/worker/package.json apps/worker/package.json
COPY packages/core/package.json packages/core/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/storage/package.json packages/storage/package.json
COPY packages/queue/package.json packages/queue/package.json

COPY --from=builder /repo/apps/worker/dist ./apps/worker/dist
COPY --from=builder /repo/packages/core/dist ./packages/core/dist
COPY --from=builder /repo/packages/db/dist ./packages/db/dist
COPY --from=builder /repo/packages/storage/dist ./packages/storage/dist
COPY --from=builder /repo/packages/queue/dist ./packages/queue/dist

RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --prod --frozen-lockfile

USER worker

CMD ["node", "apps/worker/dist/index.js"]
