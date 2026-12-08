# apps/worker

BullMQ worker and bioinformatics pipelines.

- Job registration is in `jobs/registry.ts`; dispatch is in `jobs/runJob.ts`.
  Analysis stages live under `jobs/bioAnalysisPipeline/`.
- Preserve job status transitions and idempotency. Retries and partial failures
  must not duplicate artifacts or leave a run stuck in `RUNNING`.
- Do not change scientific logic silently. Update `docs/insertion-inference.md`
  and add a deterministic case when the inference model changes.
- Run `bun run test:biology:strict` for pipeline changes, plus the unit and
  integration suites that cover the touched job.
- In development the worker uses local Postgres/Redis from `.dev/`; never point
  it at production.
