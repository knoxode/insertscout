import { db } from "../../db";
import {
  projects,
  genomeAssemblies,
  genomeAnnotations,
} from "../../schema";
import { eq } from "drizzle-orm";
import type { ProjectConfiguration } from "./types";

/* =========================
   Errors
   ========================= */

export class ProjectConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectConfigurationError";
  }
}

/* =========================
   Operation
   ========================= */

type Tx = Parameters<typeof db.transaction>[0] extends (tx: infer T) => any
  ? T
  : never;

export async function updateProjectConfiguration(
  projectId: string,
  config: ProjectConfiguration,
  tx?: Tx,
) {
  const run = async (tx: Tx) => {
    const project = await tx.query.projects.findFirst({
      where: eq(projects.id, projectId),
    });

    if (!project) {
      throw new ProjectConfigurationError("Project not found.");
    }

    if (project.status !== "DRAFT") {
      throw new ProjectConfigurationError(
        "Project configuration cannot be modified unless in DRAFT state.",
      );
    }

    if (config.genomeAssemblyId) {
      const genome = await tx.query.genomeAssemblies.findFirst({
        where: eq(genomeAssemblies.id, config.genomeAssemblyId),
      });

      if (!genome) {
        throw new ProjectConfigurationError(
          "Selected genome assembly does not exist.",
        );
      }
    }

    if (config.tdnaAssemblyId) {
      const tdna = await tx.query.genomeAssemblies.findFirst({
        where: eq(genomeAssemblies.id, config.tdnaAssemblyId),
      });

      if (!tdna) {
        throw new ProjectConfigurationError(
          "Selected T-DNA assembly does not exist.",
        );
      }
    }

    if (config.annotationId) {
      const annotation = await tx.query.genomeAnnotations.findFirst({
        where: eq(genomeAnnotations.id, config.annotationId),
      });

      if (!annotation) {
        throw new ProjectConfigurationError(
          "Selected annotation does not exist.",
        );
      }

      if (
        config.genomeAssemblyId &&
        annotation.assemblyId !== config.genomeAssemblyId
      ) {
        throw new ProjectConfigurationError(
          "Annotation does not belong to selected genome assembly.",
        );
      }
    }

    await tx
      .update(projects)
      .set({
        genomeAssemblyId: config.genomeAssemblyId,
        tdnaAssemblyId: config.tdnaAssemblyId,
        annotationId: config.annotationId,
        parametersJson: config.parametersJson,
      })
      .where(eq(projects.id, projectId));
  };

  if (tx) {
    return run(tx);
  }

  return db.transaction(run);
}
