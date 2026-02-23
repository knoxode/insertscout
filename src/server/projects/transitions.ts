import { db } from "@/src/lib/db";
import { projects, sampleUploads, jobs, } from "@/src/db/schema";
import { eq } from "drizzle-orm";

import { computeProjectReadiness } from "./readiness";
import { ProjectAggregate, SampleSummary } from "./types";

/* =========================
   Errors
   ========================= */

export class ProjectTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectTransitionError";
  }
}

/* =========================
   Start Analysis Transition
   ========================= */

export async function startAnalysis(projectId: string) {
  await db.transaction(async (tx) => {
    /* -------------------------
       1️⃣ Fetch Project (FOR UPDATE semantics via tx scope)
    -------------------------- */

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

    /* -------------------------
       2️⃣ Fetch Samples
    -------------------------- */

    const samples = await tx.query.sampleUploads.findMany({
      where: eq(sampleUploads.projectId, projectId),
    });

    const sampleSummaries: SampleSummary[] = samples.map((s) => ({
      id: s.id,
      status: s.status,
      deletedAt: s.deletedAt,
    }));

    /* -------------------------
       3️⃣ Build Aggregate
    -------------------------- */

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

    /* -------------------------
       4️⃣ Validate Readiness
    -------------------------- */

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

    /* -------------------------
       5️⃣ Create Jobs (One per READY Sample)
    -------------------------- */

    for (const sample of readySamples) {
      await tx.insert(jobs).values({
        projectId: project.id,
        sampleUploadId: sample.id,
        genomeAssemblyId: project.genomeAssemblyId!,
        tdnaAssemblyId: project.tdnaAssemblyId!,
        annotationId: project.annotationId ?? null,
        parametersJson: project.parametersJson,
        status: "PENDING",
      });
    }

    /* -------------------------
       6️⃣ Transition State
    -------------------------- */

    await tx
      .update(projects)
      .set({ status: "ANALYSIS_RUNNING" })
      .where(eq(projects.id, project.id));
  });
}
