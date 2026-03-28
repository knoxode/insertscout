ARG NODE_VERSION=24.13.0-slim

FROM node:${NODE_VERSION} AS base
WORKDIR /repo

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN corepack enable

# -----------------------------
# Dependencies
# -----------------------------
FROM base AS deps

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY packages/core/package.json packages/core/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/storage/package.json packages/storage/package.json
COPY packages/queue/package.json packages/queue/package.json

RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --frozen-lockfile

# -----------------------------
# Build
# -----------------------------
FROM base AS builder
ARG SKIP_DB_INIT
ENV SKIP_DB_INIT=$SKIP_DB_INIT

COPY --from=deps /repo/ ./
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json tsconfig.base.json ./
COPY apps/web apps/web
COPY packages/core packages/core
COPY packages/db packages/db
COPY packages/storage packages/storage
COPY packages/queue packages/queue

RUN pnpm --filter @insertscout/web... build

# -----------------------------
# Runtime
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
