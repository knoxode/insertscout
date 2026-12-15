import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";

process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;

const { db } = await import("../../packages/db/src/db");
const {
  artifacts,
  combinedFastaCache,
  genomeAssemblies,
  jobRuns,
  jobs,
  projects,
  sampleUploads,
  user,
} = await import("../../packages/db/src/schema");
const {
  getAdminJobRunDetail,
  getAdminJobRuns,
  getAdminOverview,
  getAdminUsers,
} = await import("../../packages/db/src/queries/admin");
const { resetCombinedReference } = await import(
  "../../packages/db/src/operations/combinedReference"
);
const { retryJobDB } = await import(
  "../../packages/db/src/operations/jobs"
);

const suffix = crypto.randomUUID();
const email = `admin-test-${suffix}@example.com`;
const retryEmail = `retry-test-${suffix}@example.com`;
const ids = {
  user: crypto.randomUUID(),
  project: crypto.randomUUID(),
  sample: crypto.randomUUID(),
  genome: crypto.randomUUID(),
  job: crypto.randomUUID(),
  run: crypto.randomUUID(),
  artifact: crypto.randomUUID(),
};
const retryIds = {
  user: crypto.randomUUID(),
  project: crypto.randomUUID(),
  sample: crypto.randomUUID(),
  genome: crypto.randomUUID(),
  tdna: crypto.randomUUID(),
  job: crypto.randomUUID(),
  combinedRef: crypto.randomUUID(),
};

async function cleanup() {
  await db
    .delete(combinedFastaCache)
    .where(eq(combinedFastaCache.id, retryIds.combinedRef));
  await db.delete(artifacts).where(eq(artifacts.id, ids.artifact));
  await db.delete(jobRuns).where(eq(jobRuns.id, ids.run));
  await db.delete(jobs).where(eq(jobs.id, ids.job));
  await db.delete(jobs).where(eq(jobs.id, retryIds.job));
  await db.delete(sampleUploads).where(eq(sampleUploads.id, ids.sample));
  await db.delete(sampleUploads).where(eq(sampleUploads.id, retryIds.sample));
  await db.delete(projects).where(eq(projects.id, ids.project));
  await db.delete(projects).where(eq(projects.id, retryIds.project));
  await db.delete(genomeAssemblies).where(eq(genomeAssemblies.id, ids.genome));
  await db
    .delete(genomeAssemblies)
    .where(eq(genomeAssemblies.id, retryIds.genome));
  await db
    .delete(genomeAssemblies)
    .where(eq(genomeAssemblies.id, retryIds.tdna));
  await db.delete(user).where(eq(user.id, ids.user));
  await db.delete(user).where(eq(user.id, retryIds.user));
}

beforeAll(async () => {
  await cleanup();

  await db.insert(user).values({
    id: ids.user,
    name: "Admin Test User",
    email,
    role: "user",
    emailVerified: true,
    onboardingCompleted: true,
  });

  await db.insert(genomeAssemblies).values({
    id: ids.genome,
    name: "Admin Test Genome",
    version: "1",
    kind: "GENOME",
    provenance: "USER",
    scope: "PRIVATE",
    ownerUserId: ids.user,
    fastaPath: "test/genome.fa",
    checksum: `checksum-${suffix}`,
  });

  await db.insert(projects).values({
    id: ids.project,
    userId: ids.user,
    name: "Admin Test Project",
    status: "DRAFT",
  });

  await db.insert(sampleUploads).values({
    id: ids.sample,
    userId: ids.user,
    projectId: ids.project,
    originalFilename: "admin-test.fastq.gz",
    storedPath: "test/admin-test.fastq.gz",
    fileSizeBytes: 123,
    checksum: `sample-${suffix}`,
    status: "READY",
    retentionExpiresAt: new Date(Date.now() + 86_400_000),
  });

  await db.insert(jobs).values({
    id: ids.job,
    sampleUploadId: ids.sample,
    projectId: ids.project,
    status: "COMPLETED",
    genomeAssemblyId: ids.genome,
  });

  await db.insert(jobRuns).values({
    id: ids.run,
    jobId: ids.job,
    status: "COMPLETED",
    workerId: "admin-test-worker",
    startedAt: new Date(Date.now() - 1_000),
    finishedAt: new Date(),
    heartbeatAt: new Date(),
  });

  await db.insert(artifacts).values({
    id: ids.artifact,
    jobRunId: ids.run,
    type: "BAM",
    path: "test/alignment.bam",
    sizeBytes: 456,
  });

  await db.insert(user).values({
    id: retryIds.user,
    name: "Retry Test User",
    email: retryEmail,
    role: "user",
    emailVerified: true,
    onboardingCompleted: true,
  });

  await db.insert(genomeAssemblies).values({
    id: retryIds.genome,
    name: "Retry Test Genome",
    version: "1",
    kind: "GENOME",
    provenance: "USER",
    scope: "PRIVATE",
    ownerUserId: retryIds.user,
    fastaPath: "test/retry-genome.fa",
    checksum: `retry-genome-${suffix}`,
  });

  await db.insert(genomeAssemblies).values({
    id: retryIds.tdna,
    name: "Retry Test TDNA",
    version: "1",
    kind: "TDNA",
    provenance: "USER",
    scope: "PRIVATE",
    ownerUserId: retryIds.user,
    fastaPath: "test/retry-tdna.fa",
    checksum: `retry-tdna-${suffix}`,
  });

  await db.insert(projects).values({
    id: retryIds.project,
    userId: retryIds.user,
    name: "Retry Test Project",
    status: "ANALYSIS_FAILED",
    failedAt: new Date(),
  });

  await db.insert(sampleUploads).values({
    id: retryIds.sample,
    userId: retryIds.user,
    projectId: retryIds.project,
    originalFilename: "retry-test.fastq.gz",
    storedPath: "test/retry-test.fastq.gz",
    fileSizeBytes: 123,
    checksum: `retry-sample-${suffix}`,
    status: "READY",
    retentionExpiresAt: new Date(Date.now() + 86_400_000),
  });

  await db.insert(jobs).values({
    id: retryIds.job,
    sampleUploadId: retryIds.sample,
    projectId: retryIds.project,
    status: "RETRYING",
    genomeAssemblyId: retryIds.genome,
    tdnaAssemblyId: retryIds.tdna,
  });

  await db.insert(combinedFastaCache).values({
    id: retryIds.combinedRef,
    genomeAssemblyId: retryIds.genome,
    plasmidAssemblyId: retryIds.tdna,
    checksum: retryIds.combinedRef,
    fastaPath: "test/combined.fa",
    fastaIndexPath: "test/combined.fa.fai",
    cassetteLength: 100,
    originalPlasmidLength: 1_000,
    backboneStart: 100,
    plasmidRotationOffset: 0,
    status: "FAILED",
  });
});

afterAll(async () => {
  await cleanup();
  // Deliberately no `db.$client.end()`. `db` is the process-wide pool created
  // lazily in packages/db/src/db.ts and every integration file shares it, so
  // closing it here made whichever file ran next fail with "Cannot use a pool
  // after calling end on the pool". File order is filesystem-dependent, so that
  // passed on one runner and failed on another. The pool belongs to the process,
  // which exits when the run ends; a file must only end what it created itself
  // (see tests/integration/db.test.ts, which owns its own Client).
});

describe("admin queries", () => {
  it("counts platform entities", async () => {
    const overview = await getAdminOverview();
    expect(overview.counts.users).toBeGreaterThanOrEqual(1);
    expect(overview.counts.projects).toBeGreaterThanOrEqual(1);
    expect(overview.counts.jobs).toBeGreaterThanOrEqual(1);
    expect(overview.counts.runs).toBeGreaterThanOrEqual(1);
    expect(overview.counts.artifacts).toBeGreaterThanOrEqual(1);
  });

  it("lists users with project and job counts", async () => {
    const { rows } = await getAdminUsers({ search: email });
    const row = rows.find((candidate) => candidate.id === ids.user);

    expect(row).toBeDefined();
    expect(row?.projectCount).toBe(1);
    expect(row?.jobCount).toBe(1);
  });

  it("lists runs across users", async () => {
    const { rows } = await getAdminJobRuns({ search: email });
    const row = rows.find((candidate) => candidate.id === ids.run);

    expect(row).toBeDefined();
    expect(row?.userEmail).toBe(email);
    expect(row?.projectName).toBe("Admin Test Project");
    expect(row?.artifactCount).toBe(1);
  });

  it("returns run detail with artifacts", async () => {
    const detail = await getAdminJobRunDetail(ids.run);

    expect(detail).not.toBeNull();
    expect(detail?.workerId).toBe("admin-test-worker");
    expect(detail?.artifacts).toHaveLength(1);
    expect(detail?.artifacts[0]?.type).toBe("BAM");
  });

  it("resets a failed combined reference and retries a job", async () => {
    const deleted = await resetCombinedReference(retryIds.combinedRef);
    expect(deleted?.id).toBe(retryIds.combinedRef);

    const job = await retryJobDB(retryIds.job);
    expect(job.id).toBe(retryIds.job);

    const jobRow = await db.query.jobs.findFirst({
      where: eq(jobs.id, retryIds.job),
    });
    expect(jobRow?.status).toBe("PENDING");

    const project = await db.query.projects.findFirst({
      where: eq(projects.id, retryIds.project),
    });
    expect(project?.status).toBe("ANALYSIS_RUNNING");
    expect(project?.failedAt).toBeNull();
  });
});
