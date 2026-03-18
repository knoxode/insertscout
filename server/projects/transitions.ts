import { db } from "@/lib/db";
import { projects, sampleUploads, jobs, } from "@/db/schema";
import { eq } from "drizzle-orm";

import { computeProjectReadiness } from "./readiness";
import { ProjectAggregate, SampleSummary } from "./types";
import { pipelineQueue } from "server/queue/pipelineQueue";

/* =========================
   Errors
   ========================= */

export class ProjectTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectTransitionError";
  }
}

function assertIsRecord(
  value: unknown
): asserts value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Invalid parametersJson: expected object");
  }
}

/* =========================
   Start Analysis Transition
   ========================= */

export async function startAnalysis(projectId: string): Promise<string[]> {
  const createdJobIds = await db.transaction(async (tx) => {
    const project = await tx.query.projects.findFirst({
      where: eq(projects.id, projectId),
    });

    if (!project) {
      throw new ProjectTransitionError("Project not found.");
    }

    if (project.status !== "DRAFT") {
      throw new ProjectTransitionError(
        "Only DRAFT projects may start analysis.",
      );
    }

    const samples = await tx.query.sampleUploads.findMany({
      where: eq(sampleUploads.projectId, projectId),
    });

    const sampleSummaries: SampleSummary[] = samples.map((s) => ({
      id: s.id,
      status: s.status,
      deletedAt: s.deletedAt,
    }));

    assertIsRecord(project.parametersJson);

    const aggregate: ProjectAggregate = {
      id: project.id,
      status: project.status,
      configuration: {
        genomeAssemblyId: project.genomeAssemblyId,
        tdnaAssemblyId: project.tdnaAssemblyId,
        annotationId: project.annotationId,
        parametersJson: project.parametersJson,
      },
    };

    const readiness = computeProjectReadiness(
      aggregate,
      sampleSummaries,
    );

    if (!readiness.isReady) {
      throw new ProjectTransitionError(
        `Project is not ready: ${readiness.blockingReasons.join(" ")}`,
      );
    }

    const readySamples = samples.filter(
      (s) => s.status === "READY" && !s.deletedAt,
    );

    const createdJobIds: string[] = [];

    for (const sample of readySamples) {
      const [created] = await tx
        .insert(jobs)
        .values({
          projectId: project.id,
          sampleUploadId: sample.id,
          genomeAssemblyId: project.genomeAssemblyId!,
          tdnaAssemblyId: project.tdnaAssemblyId!,
          annotationId: project.annotationId ?? null,
          parametersJson: project.parametersJson,
          status: "PENDING",
        })
        .returning({ id: jobs.id });

      createdJobIds.push(created.id);
    }

    await tx
      .update(projects)
      .set({ status: "ANALYSIS_RUNNING" })
      .where(eq(projects.id, project.id));

    return createdJobIds;
  });

  for (const jobId of createdJobIds) {
    await pipelineQueue.add("run", { jobId }, {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 1000,
      },
    });
  }

  return createdJobIds;
}
