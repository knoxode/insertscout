import { db } from "@/lib/db";
import { storageProvider } from "@/lib/storage";
import { projects, genomeAssemblies, jobs, jobRuns, artifacts, combinedFastaCache } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import { CollapsedBreakpoint as InsertionLocus } from "server/jobs/bioAnalysisPipeline/postAlignAnalysis/types";

import type { ProjectBase } from "./projectTypes";

/* =========================
   Domain / DTO Types
   ========================= */

/**
 * Minimal artifact DTO exposed to the frontend.
 * We intentionally avoid exposing meta files or storage internals.
 */
export type ArtifactDTO = {
  id: string;
  path: string; // full storage path or filename
  sizeBytes: number;
  createdAt: Date;
};

/**
 * Execution metadata for the chosen (latest successful) run.
 * attemptNumber is optional — include if you store it in jobRuns.
 */
export type ExecutionDTO = {
  runId: string;
  attemptNumber?: number;
  startedAt: Date;
  completedAt: Date;
  pipelineVersion?: string | null;
};

/**
 * Completed job result (one per Job / one per Sample)
 */
export type CompletedJobDTO = {
  jobId: string;

  sample: {
    id: string;
    originalFilename: string | null;
    fileSizeBytes?: number | null;
  };

  execution: ExecutionDTO;

  summary: {
    insertionCount: number;
    insertions: InsertionLocus[];
  }

  alignment: {
    bam: ArtifactDTO;
    bai: ArtifactDTO;
  };

  reference: {
    combinedFasta: ArtifactDTO;
    combinedFai: ArtifactDTO;
  };

  analysis: {
    insertionLociJson: ArtifactDTO;
  };

  manifest: ArtifactDTO;
};

/**
 * CompletedProject projection: project-level metadata + one CompletedJobDTO per Job.
 */
export type CompletedProjectDTO = {
  project: ProjectBase & {
    completedAt: Date;
    genomeAssembly: {
      id: string;
      name: string;
      version: string;
    }
  };

  jobs: CompletedJobDTO[];
};

/* =========================
   Helper Utilities
   ========================= */

function groupBy<T, K extends string | number>(arr: T[], keyFn: (t: T) => K) {
  const map = new Map<K, T[]>();
  for (const item of arr) {
    const k = keyFn(item);
    const bucket = map.get(k) ?? [];
    bucket.push(item);
    map.set(k, bucket);
  }
  return map;
}

function mapArtifactRowToDTO(row: any): ArtifactDTO {
  // adjust property names if your artifact table uses different column names
  return {
    id: row.id,
    path: row.path ?? row.filename ?? row.key,
    sizeBytes: row.fileSizeBytes ?? row.size ?? 0,
    createdAt: new Date(row.createdAt),
  };
}

/* =========================
   Artifact Normalization
   =========================
   Map artifacts (DB rows) to the semantic slots we expect
   for a successful job run. We match by filename endings because
   artifacts are stored with meaningful names.
   If your artifact table already has a role/type enum, prefer using that.
   ========================= */

function findByFilenameSuffix(artifacts: any[], suffix: string) {
  return artifacts.find((a) => {
    const name = (a.path ?? a.filename ?? a.key ?? "").toString();
    return name.endsWith(suffix);
  });
}

/* =========================
   Main Query: Completed Project Aggregate
   ========================= */

export async function getCompletedProjectAggregate(
  projectId: string,
  userId: string,
): Promise<CompletedProjectDTO> {
  /* -------------------------
     1️⃣ Fetch Project & basic checks
  -------------------------- */
  const projectRow = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  });

  if (!projectRow) {
    throw new Error("Project not found.");
  }

  if (projectRow.userId !== userId) {
    throw new Error("Unauthorized.");
  }

  // Require a completed project to be in COMPLETED state (exact enum string may vary).
  if (projectRow.status !== "ANALYSIS_COMPLETE") {
    throw new Error("Project is not completed.");
  }

  /* -------------------------
     2️⃣ Fetch Jobs (logical units) for project
     - A Job is created per sample
  -------------------------- */

  const jobRows = await db.query.jobs.findMany({
    where: eq(jobs.projectId, projectId),
    with: {
      sampleUpload: true,
    },
  });

  if (!projectRow.genomeAssemblyId) {
    throw new Error("Project is missing a genome assembly.");
  }

  const assemblyRow = await db.query.genomeAssemblies.findFirst({
    where: eq(genomeAssemblies.id, projectRow.genomeAssemblyId),
  });


  if (!assemblyRow) {
    throw new Error("Genome assembly not found for project.");
  }


  let referenceSource:
    | {
      type: "combined";
      fastaPath: string;
      faiPath: string;
    }
    | {
      type: "genome_only";
      fastaPath: string;
      faiPath: string;
    }

  if (!projectRow.genomeAssemblyId) {
    throw new Error("Missing genomeAssemblyId");
  }

  const genomeAssemblyId = projectRow.genomeAssemblyId;

  if (projectRow.tdnaAssemblyId != null) {
    const plasmidAssemblyId = projectRow.tdnaAssemblyId;

    const combined = await db.query.combinedFastaCache.findFirst({
      where: (tbl, { and, eq }) =>
        and(
          eq(tbl.genomeAssemblyId, genomeAssemblyId),
          eq(tbl.plasmidAssemblyId, plasmidAssemblyId)
        ),
    });

    if (!combined) {
      throw new Error(
        `No combined reference found for genome=${projectRow.genomeAssemblyId} plasmid=${projectRow.tdnaAssemblyId}`
      )
    }

    referenceSource = {
      type: "combined",
      fastaPath: combined.fastaPath,
      faiPath: combined.fastaIndexPath
    }
  } else {
    if (!assemblyRow.indexPath) {
      throw new Error("Genome assembly missing indexPath")
    }
    referenceSource = {
      type: "genome_only",
      fastaPath: assemblyRow.fastaPath,
      faiPath: assemblyRow.indexPath
    }
  }

  if (!jobRows.length) {
    // It's valid for a project to have zero jobs, but a 'COMPLETED' project should normally have jobs.
    // Adjust behavior as desired.
    return {
      project: {
        id: projectRow.id,
        name: projectRow.name,
        description: projectRow.description ?? null,
        createdAt: projectRow.createdAt,
        status: projectRow.status,
        completedAt: projectRow.completedAt ?? new Date(),
        genomeAssembly: {
          id: assemblyRow.id,
          name: assemblyRow?.name,
          version: assemblyRow?.version,
        }
      },
      jobs: [],
    };
  }

  const jobIds = jobRows.map((j) => j.id);

  /* -------------------------
     3️⃣ Fetch JobRuns for all jobs (attempts)
     We'll select the latest successful run per job.
  -------------------------- */

  const jobRunRows = await db.query.jobRuns.findMany({
    where: inArray(jobRuns.jobId, jobIds),
  });

  // group runs by jobId
  const runsByJob = groupBy(jobRunRows, (r) => r.jobId);

  // For each job, pick the latest SUCCESS run (by completedAt)
  const latestSuccessfulRunsByJob = new Map<string, any>(); // jobId -> jobRunRow
  for (const job of jobRows) {
    const runsForJob = runsByJob.get(job.id) ?? [];
    const successRuns = runsForJob
      .filter((r): r is typeof r & { finishedAt: Date } =>
        r.status === "COMPLETED" && r.finishedAt !== null
      )
      .slice()
      .sort((a, b) =>
        b.finishedAt.getTime() - a.finishedAt.getTime()
      );

    if (!successRuns.length) {
      throw new Error(`Job ${job.id} has no successful runs — project cannot be considered completed.`);
    }

    latestSuccessfulRunsByJob.set(job.id, successRuns[0]);
  }

  const successfulRunIds = Array.from(latestSuccessfulRunsByJob.values()).map((r) => r.id);

  /* -------------------------
     4️⃣ Fetch artifacts for the selected successful runs only
  -------------------------- */

  const artifactRows = await db.query.artifacts.findMany({
    where: inArray(artifacts.jobRunId, successfulRunIds),
  });

  const artifactsByRun = groupBy(artifactRows, (a) => a.jobRunId);
  /* -------------------------
     6️⃣ Build CompletedJobDTOs
  -------------------------- */

  const completedJobs: CompletedJobDTO[] = await Promise.all(jobRows.map(async (jobRow) => {
    const chosenRun = latestSuccessfulRunsByJob.get(jobRow.id);
    if (!chosenRun) {
      // should not happen because we already asserted, but keep defensive.
      throw new Error(`No successful run found for job ${jobRow.id}`);
    }

    const artifactsForRun = artifactsByRun.get(chosenRun.id) ?? [];

    // normalize required artifacts by filename suffix (prefer an explicit artifact.type if available)
    const bamRow = findByFilenameSuffix(artifactsForRun, "alignment.sorted.bam");
    const baiRow = findByFilenameSuffix(artifactsForRun, "alignment.sorted.bam.bai");
    const insertionJsonRow = findByFilenameSuffix(artifactsForRun, "insertionLoci.json");
    const manifestRow = findByFilenameSuffix(artifactsForRun, "manifest.json");

    // enforce invariants — fail fast if pipeline contract violated
    const missing: string[] = [];
    if (!bamRow) missing.push("alignment.sorted.bam");
    if (!baiRow) missing.push("alignment.sorted.bam.bai");
    if (!insertionJsonRow) missing.push("insertionLoci.json");
    if (!manifestRow) missing.push("manifest.json");

    if (missing.length) {
      throw new Error(
        `Job ${jobRow.id} (run ${chosenRun.id}) is missing required artifacts: ${missing.join(", ")}`,
      );
    }

    // map artifact rows -> DTOs
    const bam = mapArtifactRowToDTO(bamRow);
    const bai = mapArtifactRowToDTO(baiRow);
    const combinedFasta: ArtifactDTO = {
      id: `ref-fasta-${projectRow.id}`,
      path: referenceSource.fastaPath,
      sizeBytes: 0,
      createdAt: projectRow.createdAt,
    };

    const combinedFai: ArtifactDTO = {
      id: `ref-fai-${projectRow.id}`,
      path: referenceSource.faiPath,
      sizeBytes: 0,
      createdAt: projectRow.createdAt,
    };
    const insertionJson = mapArtifactRowToDTO(insertionJsonRow);
    const insertionRaw = await storageProvider.readText(insertionJson.path);

    let insertionData: unknown;

    try {
      insertionData = JSON.parse(insertionRaw);
    } catch (err) {
      throw new Error(
        `Invalid JSON in insertionLoci.json for job ${jobRow.id}`
      );
    }

    const insertions: InsertionLocus[] = Array.isArray(insertionData)
      ? insertionData as InsertionLocus[]
      : Array.isArray((insertionData as any)?.insertions)
        ? (insertionData as any).insertions as InsertionLocus[]
        : [];

    const insertionCount = insertions.length;
    const manifest = mapArtifactRowToDTO(manifestRow);

    // sample lookup (jobRow.sampleId expected)
    const sampleDto = {
      id: jobRow.sampleUpload?.id ?? null,
      originalFilename: jobRow.sampleUpload?.originalFilename ?? null,
      fileSizeBytes: jobRow.sampleUpload?.fileSizeBytes ?? null,
    };

    // attemptNumber optional (depends on jobRuns schema)
    const attemptNumber = (chosenRun as any).attemptNumber ?? (chosenRun as any).attempt ?? undefined;

    const exec: ExecutionDTO = {
      runId: chosenRun.id,
      attemptNumber,
      startedAt: new Date(chosenRun.startedAt),
      completedAt: new Date(chosenRun.completedAt),
      pipelineVersion: chosenRun.pipelineVersion ?? null,
    };

    const completedJob: CompletedJobDTO = {
      jobId: jobRow.id,
      sample: sampleDto,
      execution: exec,
      alignment: { bam, bai },
      reference: {
        combinedFasta,
        combinedFai,
      },
      summary: {
        insertionCount: insertionCount,
        insertions: insertions,
      },
      analysis: {
        insertionLociJson: insertionJson,
      },
      manifest,
    };

    return completedJob;
  })
  );

  /* -------------------------
     7️⃣ Return CompletedProjectDTO
  -------------------------- */

  const dto: CompletedProjectDTO = {
    project: {
      id: projectRow.id,
      name: projectRow.name,
      description: projectRow.description ?? null,
      createdAt: projectRow.createdAt,
      completedAt: projectRow.completedAt ?? new Date(),
      status: projectRow.status,
      genomeAssembly: {
        id: assemblyRow.id,
        name: assemblyRow.name,
        version: assemblyRow.version,
      },
    },
    jobs: completedJobs,
  };

  return dto;
}
