import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { and, eq, isNull } from "drizzle-orm";

import { db } from "@insertscout/db";
import {
  artifacts,
  genomeAnnotations,
  genomeAssemblies,
  jobRuns,
  jobs,
  projects,
  sampleUploads,
  user,
} from "@insertscout/db/schema";
import { storageProvider } from "@insertscout/storage";
import type { UploadType } from "@insertscout/storage";

import {
  buildDemoAnnotation,
  buildDemoFastq,
  buildDemoGenome,
  buildDemoPlasmid,
  buildFasta,
  type DemoGenome,
} from "./lib/syntheticDemoData";

const DEMO_PREFIX = "[demo]";
const DEV_USER_EMAIL = process.env.DEV_USER_EMAIL ?? "dev@insertscout.local";

type StoreOptions = {
  uploadType: UploadType;
  entityId: string;
  userId: string;
  projectId?: string;
  jobRunId?: string;
};

function daysFromNow(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function storeBuffer(
  buffer: Buffer,
  filename: string,
  options: StoreOptions,
) {
  return storageProvider.storeFile({
    uploadType: options.uploadType,
    entityId: options.entityId,
    userId: options.userId,
    projectId: options.projectId,
    jobRunId: options.jobRunId,
    originalFilename: filename,
    source: {
      kind: "stream",
      stream: Readable.from([buffer]),
      sizeBytes: buffer.length,
    },
  });
}

function runTool(command: string, args: string[], cwd: string) {
  try {
    execFileSync(command, args, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 16 * 1024 * 1024,
    });
  } catch (error) {
    throw new Error(
      `Demo seed needs ${command} (htslib/samtools) on PATH: ${String(error)}`,
    );
  }
}

function buildDemoAlignment(genome: DemoGenome) {
  const dir = mkdtempSync(path.join(tmpdir(), "insertscout-demo-bam-"));

  try {
    const samPath = path.join(dir, "demo.sam");
    const bamPath = path.join(dir, "demo.bam");
    const readLength = 20;
    const sequence = "ACGT".repeat(readLength / 4);
    const quality = "I".repeat(readLength);
    const header = [
      "@HD\tVN:1.6\tSO:coordinate",
      ...genome.records.map(
        (record) => `@SQ\tSN:${record.name}\tLN:${record.sequence.length}`,
      ),
    ];
    const read = (
      name: string,
      position: number,
      reverse: boolean,
    ) =>
      [
        name,
        reverse ? 16 : 0,
        "chr1",
        position,
        60,
        `${readLength}M`,
        "*",
        0,
        0,
        sequence,
        quality,
      ].join("\t");
    const reads = [
      read("demo-read-1", genome.insertionSite + 1, false),
      read("demo-read-2", genome.insertionSite + 6, false),
      read("demo-read-3", 16_501, true),
      read("demo-read-4", 16_506, true),
    ].sort((a, b) => {
      const aPos = Number(a.split("\t")[3]);
      const bPos = Number(b.split("\t")[3]);
      return aPos - bPos;
    });

    writeFileSync(samPath, `${header.join("\n")}\n${reads.join("\n")}\n`);
    runTool("samtools", ["view", "-b", "-o", bamPath, samPath], dir);
    runTool("samtools", ["index", bamPath], dir);

    return {
      bam: readFileSync(bamPath),
      bai: readFileSync(`${bamPath}.bai`),
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function buildDemoAnnotationIndex(gff3: string) {
  const dir = mkdtempSync(path.join(tmpdir(), "insertscout-demo-gff-"));

  try {
    const gffPath = path.join(dir, "synthetic-genome.gff3");
    const gzPath = `${gffPath}.gz`;
    writeFileSync(gffPath, gff3);
    // `bgzip -c` writes to stdout; capture it without a shell.
    const gz = execFileSync("bgzip", ["-c", gffPath], {
      cwd: dir,
      maxBuffer: 16 * 1024 * 1024,
    });
    writeFileSync(gzPath, gz);
    runTool("tabix", ["-p", "gff", gzPath], dir);

    return {
      gzip: gz,
      tbi: readFileSync(`${gzPath}.tbi`),
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function ensureAssembly(
  input: typeof genomeAssemblies.$inferInsert & {
    name: string;
    version: string;
    ownerUserId: string | null;
  },
) {
  const [existing] = await db
    .select()
    .from(genomeAssemblies)
    .where(
      and(
        eq(genomeAssemblies.name, input.name),
        eq(genomeAssemblies.version, input.version),
        input.ownerUserId === null
          ? isNull(genomeAssemblies.ownerUserId)
          : eq(genomeAssemblies.ownerUserId, input.ownerUserId),
      ),
    )
    .limit(1);

  if (existing) {
    await db
      .update(genomeAssemblies)
      .set({
        fastaPath: input.fastaPath,
        indexPath: input.indexPath,
        checksum: input.checksum,
        species: input.species,
      })
      .where(eq(genomeAssemblies.id, existing.id));

    return { id: existing.id, created: false };
  }

  const [created] = await db
    .insert(genomeAssemblies)
    .values(input)
    .returning({ id: genomeAssemblies.id });

  return { id: created!.id, created: true };
}

async function ensureAnnotation(
  input: typeof genomeAnnotations.$inferInsert & {
    name: string;
    assemblyId: string;
  },
) {
  const [existing] = await db
    .select()
    .from(genomeAnnotations)
    .where(
      and(
        eq(genomeAnnotations.name, input.name),
        eq(genomeAnnotations.assemblyId, input.assemblyId),
      ),
    )
    .limit(1);

  if (existing) {
    // Once the worker has indexed the annotation, keep its canonical .gz/.tbi
    // paths. Re-running the seed should not undo a successful index.
    if (existing.indexStatus === "COMPLETED") {
      return { id: existing.id, created: false };
    }

    const update: Partial<typeof genomeAnnotations.$inferInsert> = {
      annotationPath: input.annotationPath,
      checksum: input.checksum,
      ownerUserId: input.ownerUserId,
      scope: input.scope,
    };

    if (input.indexStatus) update.indexStatus = input.indexStatus;
    if (input.indexPath !== undefined) update.indexPath = input.indexPath;
    if (input.indexStatus === "COMPLETED") update.indexError = null;

    await db
      .update(genomeAnnotations)
      .set(update)
      .where(eq(genomeAnnotations.id, existing.id));

    return { id: existing.id, created: false };
  }

  const [created] = await db
    .insert(genomeAnnotations)
    .values(input)
    .returning({ id: genomeAnnotations.id });

  return { id: created!.id, created: true };
}

async function ensureProject(
  input: typeof projects.$inferInsert & {
    userId: string;
    name: string;
  },
) {
  const [existing] = await db
    .select()
    .from(projects)
    .where(
      and(eq(projects.userId, input.userId), eq(projects.name, input.name)),
    )
    .limit(1);

  if (existing) {
    await db
      .update(projects)
      .set({
        description: input.description,
        status: input.status,
        genomeAssemblyId: input.genomeAssemblyId,
        tdnaAssemblyId: input.tdnaAssemblyId,
        annotationId: input.annotationId,
        parametersJson: input.parametersJson,
        completedAt: input.completedAt ?? null,
        failedAt: input.failedAt ?? null,
      })
      .where(eq(projects.id, existing.id));

    return { id: existing.id, created: false };
  }

  const [created] = await db
    .insert(projects)
    .values(input)
    .returning({ id: projects.id });

  return { id: created!.id, created: true };
}

async function ensureSample(
  userId: string,
  projectId: string,
  filename: string,
  buffer: Buffer,
) {
  const [existing] = await db
    .select()
    .from(sampleUploads)
    .where(
      and(
        eq(sampleUploads.projectId, projectId),
        eq(sampleUploads.originalFilename, filename),
      ),
    )
    .limit(1);

  if (existing) {
    return { id: existing.id, created: false };
  }

  const stored = await storeBuffer(buffer, filename, {
    uploadType: "sample",
    entityId: projectId,
    projectId,
    userId,
  });

  const [created] = await db
    .insert(sampleUploads)
    .values({
      userId,
      projectId,
      originalFilename: filename,
      storedPath: stored.storedPath,
      fileSizeBytes: buffer.length,
      checksum: stored.checksum,
      status: "READY",
      retentionExpiresAt: daysFromNow(30),
    })
    .returning({ id: sampleUploads.id });

  return { id: created!.id, created: true };
}

type JobSeed = {
  projectId: string;
  sampleId: string;
  genomeAssemblyId: string;
  tdnaAssemblyId: string | null;
  annotationId: string | null;
  status: "PENDING" | "RUNNING" | "FAILED" | "COMPLETED";
  runStatus: "RUNNING" | "FAILED" | "COMPLETED";
  startedAt?: Date;
  finishedAt?: Date;
  errorMessage?: string;
};

async function ensureJobRun(seed: JobSeed) {
  let [job] = await db
    .select()
    .from(jobs)
    .where(
      and(
        eq(jobs.projectId, seed.projectId),
        eq(jobs.sampleUploadId, seed.sampleId),
      ),
    )
    .limit(1);

  if (!job) {
    [job] = await db
      .insert(jobs)
      .values({
        projectId: seed.projectId,
        sampleUploadId: seed.sampleId,
        genomeAssemblyId: seed.genomeAssemblyId,
        tdnaAssemblyId: seed.tdnaAssemblyId,
        annotationId: seed.annotationId,
        status: seed.status,
        startedAt: seed.startedAt ?? null,
        finishedAt: seed.finishedAt ?? null,
      })
      .returning();
  } else {
    [job] = await db
      .update(jobs)
      .set({
        genomeAssemblyId: seed.genomeAssemblyId,
        tdnaAssemblyId: seed.tdnaAssemblyId,
        annotationId: seed.annotationId,
        status: seed.status,
        startedAt: seed.startedAt ?? null,
        finishedAt: seed.finishedAt ?? null,
      })
      .where(eq(jobs.id, job.id))
      .returning();
  }

  let [run] = await db
    .select()
    .from(jobRuns)
    .where(eq(jobRuns.jobId, job!.id))
    .limit(1);

  if (!run) {
    [run] = await db
      .insert(jobRuns)
      .values({
        jobId: job!.id,
        status: seed.runStatus,
        workerId: "dev-seed",
        startedAt: seed.startedAt ?? new Date(),
        finishedAt: seed.finishedAt ?? null,
        heartbeatAt: seed.finishedAt ?? new Date(),
        errorMessage: seed.errorMessage ?? null,
      })
      .returning();
  } else {
    [run] = await db
      .update(jobRuns)
      .set({
        status: seed.runStatus,
        finishedAt: seed.finishedAt ?? null,
        heartbeatAt: seed.finishedAt ?? new Date(),
        errorMessage: seed.errorMessage ?? null,
      })
      .where(eq(jobRuns.id, run.id))
      .returning();
  }

  return { jobId: job!.id, runId: run!.id };
}

async function ensureArtifact(
  userId: string,
  projectId: string,
  runId: string,
  filename: string,
  buffer: Buffer,
  type: "BAM" | "BAI" | "INSERTION_JSON" | "MANIFEST" | "LOG" | "OTHER",
) {
  const stored = await storeBuffer(buffer, filename, {
    uploadType: "job_artifact",
    entityId: runId,
    projectId,
    jobRunId: runId,
    userId,
  });

  const [existing] = await db
    .select()
    .from(artifacts)
    .where(
      and(
        eq(artifacts.jobRunId, runId),
        eq(artifacts.path, stored.storedPath),
      ),
    )
    .limit(1);

  if (existing) {
    await db
      .update(artifacts)
      .set({ sizeBytes: buffer.length, type })
      .where(eq(artifacts.id, existing.id));

    return { id: existing.id, created: false };
  }

  const [created] = await db
    .insert(artifacts)
    .values({
      jobRunId: runId,
      type,
      path: stored.storedPath,
      sizeBytes: buffer.length,
    })
    .returning({ id: artifacts.id });

  return { id: created!.id, created: true };
}

async function main() {
  const [devUser] = await db
    .select()
    .from(user)
    .where(eq(user.email, DEV_USER_EMAIL))
    .limit(1);

  if (!devUser) {
    console.error(
      `Dev user ${DEV_USER_EMAIL} not found. Run \`bun run db:seed:dev\` first.`,
    );
    process.exit(1);
  }

  const genome = buildDemoGenome();
  const plasmid = buildDemoPlasmid();

  const genomeFasta = buildFasta(genome.records);
  const plasmidFasta = buildFasta([
    { name: plasmid.name, sequence: plasmid.sequence },
  ]);
  const annotationGff3 = buildDemoAnnotation(genome);
  const demoAlignment = buildDemoAlignment(genome);
  const annotationIndex = buildDemoAnnotationIndex(annotationGff3);

  const genomeFile = await storeBuffer(
    Buffer.from(genomeFasta.fasta),
    "synthetic-genome.fa",
    {
      uploadType: "genome",
      entityId: "demo-genome-v1",
      userId: devUser.id,
    },
  );
  const genomeIndex = await storeBuffer(
    Buffer.from(genomeFasta.fai),
    "synthetic-genome.fa.fai",
    {
      uploadType: "genome",
      entityId: "demo-genome-v1",
      userId: devUser.id,
    },
  );

  const plasmidFile = await storeBuffer(
    Buffer.from(plasmidFasta.fasta),
    "synthetic-plasmid.fa",
    {
      uploadType: "tdna",
      entityId: "demo-plasmid-v1",
      userId: devUser.id,
    },
  );
  const plasmidIndex = await storeBuffer(
    Buffer.from(plasmidFasta.fai),
    "synthetic-plasmid.fa.fai",
    {
      uploadType: "tdna",
      entityId: "demo-plasmid-v1",
      userId: devUser.id,
    },
  );

  const annotationFile = await storeBuffer(
    Buffer.from(annotationGff3),
    "synthetic-genome.gff3",
    {
      uploadType: "annotation",
      entityId: "demo-annotation-v1",
      userId: devUser.id,
    },
  );
  await storeBuffer(annotationIndex.gzip, "synthetic-genome.gff3.gz", {
    uploadType: "annotation",
    entityId: "demo-annotation-v1",
    userId: devUser.id,
  });
  const annotationTbi = await storeBuffer(
    annotationIndex.tbi,
    "synthetic-genome.gff3.gz.tbi",
    {
      uploadType: "annotation",
      entityId: "demo-annotation-v1",
      userId: devUser.id,
    },
  );

  const genomeAssembly = await ensureAssembly({
    name: "Synthetic Arabidopsis (demo)",
    version: "v1",
    species: "Arabidopsis thaliana",
    kind: "GENOME",
    provenance: "SYSTEM",
    scope: "GLOBAL",
    ownerUserId: null,
    fastaPath: genomeFile.storedPath,
    indexPath: genomeIndex.storedPath,
    checksum: genomeFile.checksum,
  });

  const plasmidAssembly = await ensureAssembly({
    name: "pDemo T-DNA (demo)",
    version: "v1",
    species: null,
    kind: "TDNA",
    provenance: "SYSTEM",
    scope: "GLOBAL",
    ownerUserId: null,
    fastaPath: plasmidFile.storedPath,
    indexPath: plasmidIndex.storedPath,
    checksum: plasmidFile.checksum,
  });

  const annotation = await ensureAnnotation({
    assemblyId: genomeAssembly.id,
    name: "Synthetic annotation (demo)",
    version: "v1",
    format: "GFF3",
    annotationPath: annotationFile.storedPath,
    checksum: annotationFile.checksum,
    provenance: "SYSTEM",
    scope: "PRIVATE",
    ownerUserId: devUser.id,
    indexStatus: "COMPLETED",
    indexPath: annotationTbi.storedPath,
  });

  const now = new Date();
  const runningStartedAt = new Date(now.getTime() - 5 * 60 * 1000);
  const completedStartedAt = new Date(now.getTime() - 10 * 60 * 1000);
  const completedFinishedAt = new Date(now.getTime() - 9 * 60 * 1000);

  const draftEmpty = await ensureProject({
    userId: devUser.id,
    name: `${DEMO_PREFIX} Draft - empty`,
    description:
      "A blank draft project. Use this to test reference and sample selection.",
    status: "DRAFT",
    parametersJson: {},
  });

  const draftReady = await ensureProject({
    userId: devUser.id,
    name: `${DEMO_PREFIX} Draft - ready`,
    description:
      "A draft project with references and two synthetic samples ready to run.",
    status: "DRAFT",
    genomeAssemblyId: genomeAssembly.id,
    tdnaAssemblyId: plasmidAssembly.id,
    annotationId: annotation.id,
    parametersJson: {},
  });

  const runningProject = await ensureProject({
    userId: devUser.id,
    name: `${DEMO_PREFIX} Running analysis`,
    description: "A project with one sample currently being analysed.",
    status: "ANALYSIS_RUNNING",
    genomeAssemblyId: genomeAssembly.id,
    tdnaAssemblyId: plasmidAssembly.id,
    annotationId: annotation.id,
    parametersJson: {},
  });

  const completedProject = await ensureProject({
    userId: devUser.id,
    name: `${DEMO_PREFIX} Completed analysis`,
    description:
      "A completed genome-only project with synthetic insertion results.",
    status: "ANALYSIS_COMPLETE",
    genomeAssemblyId: genomeAssembly.id,
    tdnaAssemblyId: null,
    annotationId: annotation.id,
    parametersJson: {},
    completedAt: completedFinishedAt,
  });

  const draftSamples = [
    await ensureSample(
      devUser.id,
      draftReady.id,
      "demo-sample-01.fastq.gz",
      buildDemoFastq(genome, plasmid, { seed: 0x11111111, readCount: 120 }),
    ),
    await ensureSample(
      devUser.id,
      draftReady.id,
      "demo-sample-02.fastq.gz",
      buildDemoFastq(genome, plasmid, { seed: 0x22222222, readCount: 120 }),
    ),
  ];

  const runningSample = await ensureSample(
    devUser.id,
    runningProject.id,
    "demo-running.fastq.gz",
    buildDemoFastq(genome, plasmid, { seed: 0x33333333, readCount: 150 }),
  );

  const completedSample = await ensureSample(
    devUser.id,
    completedProject.id,
    "demo-completed.fastq.gz",
    buildDemoFastq(genome, plasmid, { seed: 0x44444444, readCount: 150 }),
  );

  await ensureJobRun({
    projectId: runningProject.id,
    sampleId: runningSample.id,
    genomeAssemblyId: genomeAssembly.id,
    tdnaAssemblyId: plasmidAssembly.id,
    annotationId: annotation.id,
    status: "RUNNING",
    runStatus: "RUNNING",
    startedAt: runningStartedAt,
  });

  const completedRun = await ensureJobRun({
    projectId: completedProject.id,
    sampleId: completedSample.id,
    genomeAssemblyId: genomeAssembly.id,
    tdnaAssemblyId: null,
    annotationId: annotation.id,
    status: "COMPLETED",
    runStatus: "COMPLETED",
    startedAt: completedStartedAt,
    finishedAt: completedFinishedAt,
  });

  const insertionLoci = [
    {
      chr: "chr1",
      strand: "+",
      position: genome.insertionSite,
      positions: [genome.insertionSite, genome.insertionSite + 1],
      supportingReads: ["junction_left_1", "junction_right_2"],
      support: 2,
      confidence: "high",
    },
    {
      chr: "chr1",
      strand: "-",
      position: 16_500,
      positions: [16_500],
      supportingReads: ["chr1_42"],
      support: 1,
      confidence: "low",
    },
  ];

  await ensureArtifact(
    devUser.id,
    completedProject.id,
    completedRun.runId,
    "alignment.sorted.bam",
    demoAlignment.bam,
    "BAM",
  );
  await ensureArtifact(
    devUser.id,
    completedProject.id,
    completedRun.runId,
    "alignment.sorted.bam.bai",
    demoAlignment.bai,
    "BAI",
  );
  await ensureArtifact(
    devUser.id,
    completedProject.id,
    completedRun.runId,
    "insertionLoci.json",
    Buffer.from(`${JSON.stringify(insertionLoci, null, 2)}\n`),
    "INSERTION_JSON",
  );
  await ensureArtifact(
    devUser.id,
    completedProject.id,
    completedRun.runId,
    "manifest.json",
    Buffer.from(
      `${JSON.stringify(
        {
          pipelineVersion: "demo-seed",
          generatedAt: completedFinishedAt.toISOString(),
          sample: "demo-completed.fastq.gz",
          insertionCount: insertionLoci.length,
          synthetic: true,
        },
        null,
        2,
      )}\n`,
    ),
    "MANIFEST",
  );

  console.log("Seeded synthetic demo data.");
  console.log(`  User:       ${devUser.email}`);
  console.log(`  Genome:     ${genomeAssembly.id}`);
  console.log(`  Plasmid:    ${plasmidAssembly.id}`);
  console.log(`  Annotation: ${annotation.id}`);
  console.log(
    `  Projects:   ${draftEmpty.id}, ${draftReady.id}, ${runningProject.id}, ${completedProject.id}`,
  );
  console.log(
    `  Samples:    ${draftSamples.length} draft, 1 running, 1 completed`,
  );
  console.log("");
  console.log("Open http://localhost:3000/overview");
  console.log("The data is synthetic and safe to delete or re-seed.");
}

await main();
process.exit(0);
