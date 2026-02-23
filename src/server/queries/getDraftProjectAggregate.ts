import { db } from "@/src/lib/db";
import { projects, sampleUploads, genomeAssemblies, } from "@/src/db/schema";
import { eq, and, isNull } from "drizzle-orm";

import { computeProjectReadiness } from "@/src/server/projects/readiness";
import { ProjectAggregate, SampleSummary, ProjectStatus, } from "@/src/server/projects/types";
import { SampleUploadStatus, } from "@/src/server/samples/types";

/* =========================
   DTO Types (Read Model)
   ========================= */

export type DraftProjectDTO = {
  project: {
    id: string;
    name: string;
    description: string | null;
    createdAt: Date;
    status: ProjectStatus;
    configuration: {
      genomeAssemblyId: string | null;
      tdnaAssemblyId: string | null;
      annotationId: string | null;
      parametersJson: Record<string, unknown>;
    };
  };

  samples: {
    id: string;
    originalFilename: string;
    status: SampleUploadStatus;
    fileSizeBytes: number;
    createdAt: Date;
  }[];

  selectableReferences: {
    genomeAssemblies: {
      id: string;
      name: string;
      version: string;
    }[];

    tdnaAssemblies: {
      id: string;
      name: string;
      version: string;
    }[];

    annotations: {
      id: string;
      name: string;
      version: string | null;
      assemblyId: string;
    }[];
  };

  readiness: ReturnType<typeof computeProjectReadiness>;
};

/* =========================
   Main Query
   ========================= */

export async function getDraftProjectAggregate(
  projectId: string,
  userId: string,
): Promise<DraftProjectDTO> {
  /* -------------------------
     1️⃣ Fetch Project
  -------------------------- */

  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  });
  console.log("Incoming projectId:", projectId);
  if (!project) {
    throw new Error("Project not found.");
  }

  if (project.userId !== userId) {
    throw new Error("Unauthorized.");
  }

  /* -------------------------
     2️⃣ Fetch Samples
  -------------------------- */

  const samples = await db.query.sampleUploads.findMany({
    where: and(
      eq(sampleUploads.projectId, projectId),
      isNull(sampleUploads.deletedAt),
    ),
  });

  const sampleSummaries: SampleSummary[] = samples.map((s) => ({
    id: s.id,
    status: s.status,
    deletedAt: s.deletedAt,
  }));

  /* -------------------------
     3️⃣ Fetch Selectable Genome Assemblies
  -------------------------- */

  const allAssemblies = await db.query.genomeAssemblies.findMany({
    where: and(
      eq(genomeAssemblies.isLocked, false), // optional constraint
    ),
  });

  // Split by kind
  const genomeAssembliesOptions = allAssemblies
    .filter((a) => a.kind === "GENOME" && (a.ownerUserId === userId || a.scope === "GLOBAL"))
    .map((a) => ({
      id: a.id,
      name: a.name,
      version: a.version,

    }));

  const tdnaAssembliesOptions = allAssemblies
    .filter((a) => a.kind === "TDNA" && (a.ownerUserId === userId || a.scope === "GLOBAL"))
    .map((a) => ({
      id: a.id,
      name: a.name,
      version: a.version,
    }));

  /* -------------------------
     4️⃣ Fetch Annotations
  -------------------------- */

  const annotations = await db.query.genomeAnnotations.findMany();

  const annotationOptions = annotations.map((a) => ({
    id: a.id,
    name: a.name,
    version: a.version,
    assemblyId: a.assemblyId,
  }));

  /* -------------------------
     5️⃣ Build Aggregate
  -------------------------- */

  const aggregate: ProjectAggregate = {
    id: project.id,
    status: project.status as ProjectStatus,
    configuration: {
      genomeAssemblyId: project.genomeAssemblyId,
      tdnaAssemblyId: project.tdnaAssemblyId,
      annotationId: project.annotationId,
      parametersJson: project.parametersJson,
    },
  };

  /* -------------------------
     6️⃣ Compute Readiness
  -------------------------- */

  const readiness = computeProjectReadiness(
    aggregate,
    sampleSummaries,
  );

  /* -------------------------
     7️⃣ Return DTO
  -------------------------- */

  return {
    project: {
      id: project.id,
      name: project.name,
      description: project.description,
      createdAt: project.createdAt,
      status: aggregate.status,
      configuration: aggregate.configuration,
    },

    samples: samples.map((s) => ({
      id: s.id,
      originalFilename: s.originalFilename,
      status: s.status,
      fileSizeBytes: s.fileSizeBytes,
      createdAt: s.createdAt,
    })),

    selectableReferences: {
      genomeAssemblies: genomeAssembliesOptions,
      tdnaAssemblies: tdnaAssembliesOptions,
      annotations: annotationOptions,
    },

    readiness,
  };
}
