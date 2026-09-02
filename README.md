# InsertScout

InsertScout is a web application for processing, analysing, and visualising
genomic insertion data.

It provides a browser-based interface for managing projects and reference data,
running asynchronous bioinformatics workflows, and exploring the resulting
insertion loci and genomic context.

## Architecture

InsertScout is a pnpm monorepo containing two deployable applications and a set
of shared internal packages.

```text
insertscout/
├── apps/
│   ├── web/          # Next.js web application
│   └── worker/       # Background job worker
│
├── packages/
│   ├── core/         # Application/domain logic
│   ├── db/           # Database access and operations
│   ├── queue/        # Background job queue
│   └── storage/      # Artifact and object storage
│
└── tests/
```

The internal packages are **source-oriented workspace libraries**. During
development, the web application and worker consume their TypeScript source
directly rather than requiring each package to be compiled first.

For production, the applications own their respective build processes:

- **Web** — built by Next.js
- **Worker** — bundled with tsup

This keeps development fast while producing self-contained artifacts for
deployment.

## Requirements

- Node.js 24
- pnpm 10
- PostgreSQL
- Redis

Additional infrastructure may be required depending on the configured storage
backend and analysis environment.

## Installation

Clone the repository and install all workspace dependencies:

```bash
pnpm install
```

pnpm automatically links the internal `@insertscout/*` workspace packages.

## Environment

InsertScout uses environment variables for database, queue, storage,
authentication, and application configuration.

Create the appropriate local environment files before starting the applications.

The web application uses Next.js environment loading, while the worker loads the
repository environment when started in development.

Do not commit secrets or local environment files.

## Development

### Web

From the repository root:

```bash
pnpm dev:web
```

or:

```bash
pnpm dev
```

The application will be available at:

```text
http://localhost:3000
```

Next.js/Turbopack watches both the web application and imported workspace
source, so changes under directories such as:

```text
packages/core/src
packages/db/src
packages/storage/src
```

are reflected during development without rebuilding those packages.

### Worker

Start the background worker with:

```bash
pnpm dev:worker
```

The worker consumes the same internal workspace packages directly from source
during development.

## Building

Build both deployable applications from the repository root:

```bash
pnpm build
```

This runs the equivalent of:

```bash
pnpm build:web
pnpm build:worker
```

### Web build

```bash
pnpm build:web
```

Next.js builds the web application and includes the required internal workspace
code in its production output.

### Worker build

```bash
pnpm build:worker
```

The worker is bundled with tsup. Internal `@insertscout/*` packages are included
in the worker bundle.

The resulting worker entrypoint is:

```text
apps/worker/dist/index.js
```

## Workspace packages

Internal packages are imported through their package names rather than through
filesystem paths.

For example:

```ts
import { something } from "@insertscout/core";
import { somethingElse } from "@insertscout/db";
import { createJob } from "@insertscout/db/operations/jobs";
```

Avoid imports that reach directly into another workspace:

```ts
// Don't do this
import { something } from "../../packages/db/src/...";

// Use the package's public API instead
import { something } from "@insertscout/db/...";
```

Each package's `exports` field defines its public API.

## Database

Database access is provided by:

```text
@insertscout/db
```

InsertScout uses PostgreSQL with Drizzle ORM.

Database commands are available from the database workspace:

```bash
pnpm --filter @insertscout/db db:generate
pnpm --filter @insertscout/db db:migrate
pnpm --filter @insertscout/db db:push
```

Generated migration history under the Drizzle directory should be treated
separately from disposable build output.

## Background jobs

Long-running and asynchronous work is handled by the worker application.

The worker uses BullMQ and Redis for job coordination:

```text
Web
 │
 ▼
Queue (Redis)
 │
 ▼
Worker
 │
 ├── Database
 ├── Storage
 └── Analysis pipeline
```

The web application and worker share domain, database, queue, and storage
functionality through the internal workspace packages.

## Storage

Artifact storage is abstracted through:

```text
@insertscout/storage
```

This allows application code to work against the configured storage backend
without coupling domain logic to a particular storage implementation.

## Build artifacts

Generated build output is not source code and should not be committed.

Typical generated directories include:

```text
apps/web/.next/
apps/worker/dist/
packages/*/dist/
```

TypeScript incremental build metadata such as:

```text
*.tsbuildinfo
```

is also disposable.

The source of truth for internal packages lives under:

```text
packages/*/src/
```

## Docker

InsertScout is designed to build its deployable applications from monorepo
source.

The web production image uses the Next.js standalone output, while the worker is
deployed from its tsup-generated bundle.

Conceptually:

```text
packages/*/src
      │
      ├──────────────┐
      ▼              ▼
 Next build        tsup
      │              │
      ▼              ▼
 Web image       Worker image
```

Internal package `dist` directories are therefore not required as inputs to the
application builds.

## Useful commands

| Command             | Description                              |
| ------------------- | ---------------------------------------- |
| `pnpm install`      | Install all workspace dependencies       |
| `pnpm dev`          | Start the web application in development |
| `pnpm dev:web`      | Start the web application                |
| `pnpm dev:worker`   | Start the background worker              |
| `pnpm build`        | Build web and worker                     |
| `pnpm build:web`    | Build only the web application           |
| `pnpm build:worker` | Build only the worker                    |
| `pnpm lint`         | Lint workspaces                          |
| `pnpm test`         | Run tests                                |

## Technology

InsertScout is built with:

- Next.js and React
- TypeScript
- pnpm workspaces
- PostgreSQL
- Drizzle ORM
- BullMQ and Redis
- tsup
- JBrowse
- Docker

## License

See the repository's license for usage and distribution terms.
