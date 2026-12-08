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
# Install from manifests only, so source edits do not invalidate this layer.
FROM build-base AS deps

COPY package.json bun.lock ./
COPY apps/web/package.json apps/web/package.json
COPY apps/worker/package.json apps/worker/package.json
COPY packages/core/package.json packages/core/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/logger/package.json packages/logger/package.json
COPY packages/storage/package.json packages/storage/package.json
COPY packages/queue/package.json packages/queue/package.json

RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

# -----------------------------
# Build
# -----------------------------
FROM build-base AS builder

COPY --from=deps /repo/ ./
COPY tsconfig.json tsconfig.base.json ./
COPY apps/worker apps/worker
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
 && bun run --filter @insertscout/worker build

# -----------------------------
# Production dependencies
# -----------------------------
FROM build-base AS prod-deps

COPY package.json bun.lock ./
COPY apps/worker/package.json apps/worker/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/core/package.json packages/core/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/logger/package.json packages/logger/package.json
COPY packages/storage/package.json packages/storage/package.json
COPY packages/queue/package.json packages/queue/package.json

RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --production --frozen-lockfile

# -----------------------------
# Runtime (Node + bioinformatics tools)
# -----------------------------
FROM node:${NODE_VERSION} AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN useradd --system --uid 1001 worker \
 && apt-get update \
 && apt-get install -y --no-install-recommends \
    build-essential \
    samtools \
    tabix \
    bamtools \
    curl \
    perl \
    perl-doc \
    sensible-utils \
    cpanminus \
    libsort-naturally-perl \
    minimap2 \
    libhts-dev \
    ca-certificates \
 && cpanm --no-interactive --notest Sort::Topological \
 && apt-get purge -y --auto-remove build-essential cpanminus \
 && rm -rf /var/lib/apt/lists/*

RUN perl -MSort::Topological -e 'print "ok\n"'

RUN curl -L https://github.com/billzt/gff3sort/archive/refs/heads/master.tar.gz \
    | tar -xz \
 && mv gff3sort-master/gff3sort.pl /usr/local/bin/gff3sort \
 && chmod +x /usr/local/bin/gff3sort \
 && rm -rf gff3sort-master

COPY --from=prod-deps /repo/ ./

COPY --from=builder /repo/apps/worker/dist ./apps/worker/dist
COPY --from=builder /repo/packages/core/dist ./packages/core/dist
COPY --from=builder /repo/packages/db/dist ./packages/db/dist
COPY --from=builder /repo/packages/logger/dist ./packages/logger/dist
COPY --from=builder /repo/packages/storage/dist ./packages/storage/dist
COPY --from=builder /repo/packages/queue/dist ./packages/queue/dist

RUN samtools --version
RUN minimap2 --version
RUN command -v gff3sort
RUN gff3sort --version || true
RUN command -v bgzip
RUN command -v tabix

USER worker

CMD ["node", "apps/worker/dist/index.js"]
