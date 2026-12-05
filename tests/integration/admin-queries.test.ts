import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";

process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;

const { db } = await import("../../packages/db/src/db");
const {
  artifacts,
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

const suffix = crypto.randomUUID();
const email = `admin-test-${suffix}@example.com`;
const ids = {
  user: crypto.randomUUID(),
  project: crypto.randomUUID(),
  sample: crypto.randomUUID(),
  genome: crypto.randomUUID(),
  job: crypto.randomUUID(),
  run: crypto.randomUUID(),
  artifact: crypto.randomUUID(),
};

async function cleanup() {
  await db.delete(artifacts).where(eq(artifacts.id, ids.artifact));
  await db.delete(jobRuns).where(eq(jobRuns.id, ids.run));
  await db.delete(jobs).where(eq(jobs.id, ids.job));
  await db.delete(sampleUploads).where(eq(sampleUploads.id, ids.sample));
  await db.delete(projects).where(eq(projects.id, ids.project));
  await db.delete(genomeAssemblies).where(eq(genomeAssemblies.id, ids.genome));
  await db.delete(user).where(eq(user.id, ids.user));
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
});

afterAll(async () => {
  await cleanup();
  await db.$client.end();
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
});
