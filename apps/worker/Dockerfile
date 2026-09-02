ARG NODE_VERSION=24.13.0-slim

# ============================================================
# Build
# ============================================================

FROM node:${NODE_VERSION} AS builder

WORKDIR /repo

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN corepack enable

# Copy manifests first for dependency-layer caching
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json tsconfig.base.json ./
COPY apps/worker/package.json apps/worker/package.json
COPY packages/core/package.json packages/core/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/queue/package.json packages/queue/package.json
COPY packages/storage/package.json packages/storage/package.json

RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --frozen-lockfile

# Worker build consumes workspace source directly
COPY apps/worker apps/worker
COPY packages/core packages/core
COPY packages/db packages/db
COPY packages/queue packages/queue
COPY packages/storage packages/storage

RUN pnpm --filter @insertscout/worker build


# ============================================================
# Runtime
# ============================================================

FROM node:${NODE_VERSION} AS runner

WORKDIR /app

ENV NODE_ENV=production

# System + bioinformatics dependencies
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      build-essential \
      bamtools \
      ca-certificates \
      cpanminus \
      curl \
      genometools \
      libhts-dev \
      libsort-naturally-perl \
      minimap2 \
      perl \
      samtools \
      tabix \
 && cpanm --no-interactive --notest Sort::Topological \
 && apt-get purge -y --auto-remove build-essential cpanminus \
 && rm -rf /var/lib/apt/lists/*

# gff3sort
RUN curl -fsSL https://github.com/billzt/gff3sort/archive/refs/heads/master.tar.gz \
    | tar -xz \
 && install -m 0755 gff3sort-master/gff3sort.pl /usr/local/bin/gff3sort \
 && rm -rf gff3sort-master

# Production Node dependencies
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/worker/package.json apps/worker/package.json
COPY packages/core/package.json packages/core/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/queue/package.json packages/queue/package.json
COPY packages/storage/package.json packages/storage/package.json

RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --prod --frozen-lockfile

# Application bundle
COPY --from=builder /repo/apps/worker/dist ./apps/worker/dist

# Run unprivileged
RUN useradd --system --uid 1001 worker
USER worker

CMD ["node", "apps/worker/dist/index.js"]
