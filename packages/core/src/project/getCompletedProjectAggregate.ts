import { findJobsWithSamples } from "@insertscout/db/queries/domain";
import { findProjectOwnedByUser, findCombinedReference, findGenomeAssemblyById, findArtifactsByRunIds, findJobRunsByJobIds } from "@insertscout/db/queries/primitives";
import { storageProvider } from "@insertscout/storage";
import { selectLatestSuccessfulRuns } from "@insertscout/core/jobs/selectLatestSuccessfulRuns";
import type { InsertionLocus } from "../analysis/insertion";
import type { DetectionDiagnostics } from "../analysis/detectionSummary";
import type { ProjectBase } from "./types";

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
  };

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

  /** Read-composition diagnostics from the run manifest, when present. */
  detection?: DetectionDiagnostics | null;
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
    };
  };

  jobs: CompletedJobDTO[];
};

/* =========================
   Helper Utilities
   ========================= */

function mapArtifactRowToDTO(row: any): ArtifactDTO {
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
  const projectRow = await findProjectOwnedByUser(projectId, userId);
  if (!projectRow) {
    throw new Error("Project not found.");
  }

  if (projectRow.userId !== userId) {
    throw new Error("Unauthorized.");
  }

  if (projectRow.status !== "ANALYSIS_COMPLETE") {
    throw new Error("Project is not completed.");
  }

  /* -------------------------
     2️⃣ Fetch Jobs (logical units) for project
        - A Job is created per sample
        - Exclude deleted samples at the SQL layer
  -------------------------- */

  const jobRows = await findJobsWithSamples(projectId);

  if (!projectRow.genomeAssemblyId) {
    throw new Error("Project is missing a genome assembly.");
  }

  const assemblyRow = await findGenomeAssemblyById(projectRow.genomeAssemblyId);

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
    };

  const genomeAssemblyId = projectRow.genomeAssemblyId;

  if (projectRow.tdnaAssemblyId != null) {
    const plasmidAssemblyId = projectRow.tdnaAssemblyId;

    const combined = await findCombinedReference(genomeAssemblyId, plasmidAssemblyId);

    if (!combined) {
      throw new Error(
        `No combined reference found for genome=${projectRow.genomeAssemblyId} plasmid=${projectRow.tdnaAssemblyId}`,
      );
    }

    referenceSource = {
      type: "combined",
      fastaPath: combined.fastaPath,
      faiPath: combined.fastaIndexPath,
    };
  } else {
    if (!assemblyRow.indexPath) {
      throw new Error("Genome assembly missing indexPath");
    }

    referenceSource = {
      type: "genome_only",
      fastaPath: assemblyRow.fastaPath,
      faiPath: assemblyRow.indexPath,
    };
  }

  if (!jobRows.length) {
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
          name: assemblyRow.name,
          version: assemblyRow.version,
        },
      },
      jobs: [],
    };
  }

  const jobIds = jobRows.map((j) => j.id);

  /* -------------------------
     3️⃣ Fetch JobRuns for all jobs (attempts)
        We'll select the latest successful run per job.
  -------------------------- */

  const jobRunRows = await findJobRunsByJobIds(jobIds);

  const latestSuccessfulRunsByJob = selectLatestSuccessfulRuns(
    jobRows,
    jobRunRows
  );

  const successfulRunIds = Array.from(latestSuccessfulRunsByJob.values()).map(
    (r) => r.id,
  );

  /* -------------------------
     4️⃣ Fetch artifacts for the selected successful runs only
  -------------------------- */

  const artifactsByRun = await findArtifactsByRunIds(successfulRunIds);

  /* -------------------------
     6️⃣ Build CompletedJobDTOs
  -------------------------- */

  const completedJobs: CompletedJobDTO[] = await Promise.all(
    jobRows.map(async (jobRow) => {
      const chosenRun = latestSuccessfulRunsByJob.get(jobRow.id);
      if (!chosenRun) {
        throw new Error(`No successful run found for job ${jobRow.id}`);
      }

      const artifactsForRun = artifactsByRun.get(chosenRun.id) ?? [];

      const bamRow = findByFilenameSuffix(
        artifactsForRun,
        "alignment.sorted.bam",
      );
      const baiRow = findByFilenameSuffix(
        artifactsForRun,
        "alignment.sorted.bam.bai",
      );
      const insertionJsonRow = findByFilenameSuffix(
        artifactsForRun,
        "insertionLoci.json",
      );
      const manifestRow = findByFilenameSuffix(artifactsForRun, "manifest.json");

      const missing: string[] = [];
      if (!bamRow) missing.push("alignment.sorted.bam");
      if (!baiRow) missing.push("alignment.sorted.bam.bai");
      if (!insertionJsonRow) missing.push("insertionLoci.json");
      if (!manifestRow) missing.push("manifest.json");

      if (missing.length) {
        throw new Error(
          `Job ${jobRow.id} (run ${chosenRun.id}) is missing required artifacts: ${missing.join(
            ", ",
          )}`,
        );
      }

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
      } catch {
        throw new Error(
          `Invalid JSON in insertionLoci.json for job ${jobRow.id}`,
        );
      }

      const insertions: InsertionLocus[] = Array.isArray(insertionData)
        ? (insertionData as InsertionLocus[])
        : Array.isArray((insertionData as any)?.insertions)
          ? ((insertionData as any).insertions as InsertionLocus[])
          : [];

      // Only cassette junctions with at least the minimum read support count
      // as insertions. Backbone junctions are reported separately, and
      // single-read calls stay in the list as low-confidence candidates.
      const insertionCount = insertions.filter(
        (locus) =>
          (locus.kind ?? "cassette") !== "backbone" &&
          (locus.confidence ?? "high") === "high",
      ).length;
      const manifest = mapArtifactRowToDTO(manifestRow);

      let detection: DetectionDiagnostics | null = null;
      try {
        const manifestRaw = await storageProvider.readText(manifest.path);
        const manifestData = JSON.parse(manifestRaw);
        if (
          manifestData?.diagnostics &&
          typeof manifestData.diagnostics === "object"
        ) {
          detection = manifestData.diagnostics as DetectionDiagnostics;
        }
      } catch {
        // Older runs may have no diagnostics; the UI falls back gracefully.
      }

      const sampleDto = {
        id: jobRow.sampleUpload?.id ?? null,
        originalFilename: jobRow.sampleUpload?.originalFilename ?? null,
        fileSizeBytes: jobRow.sampleUpload?.fileSizeBytes ?? null,
      };

      const attemptNumber =
        (chosenRun as any).attemptNumber ?? (chosenRun as any).attempt ?? undefined;

      const exec: ExecutionDTO = {
        runId: chosenRun.id,
        attemptNumber,
        startedAt: new Date(chosenRun.startedAt),
        completedAt: new Date(chosenRun.finishedAt!),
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
          insertionCount,
          insertions,
        },
        analysis: {
          insertionLociJson: insertionJson,
        },
        manifest,
        detection,
      };

      return completedJob;
    }),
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
