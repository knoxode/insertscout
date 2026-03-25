import type { DBDraftProjectDTO } from "@insertscout/db/queries/domain";
import { getDraftProjectAggregateDB } from "@insertscout/db/queries/domain";
import { computeProjectReadiness, type ProjectReadinessResult } from "./readiness";

/* =========================
   DTO Types (Read Model)
   ========================= */

export type DraftProjectDTO = DBDraftProjectDTO & {
  readiness: ProjectReadinessResult
}

export async function getDraftProjectAggregate(
  projectId: string,
  userId: string,
): Promise<DraftProjectDTO> {
  const dbResult = await getDraftProjectAggregateDB(projectId, userId);
  const readiness = computeProjectReadiness(
    {
      id: dbResult.project.id,
      status: dbResult.project.status,
      configuration: dbResult.project.configuration,
    },
    dbResult.samples.map((s) => ({
      id: s.id,
      status: s.status,
      deletedAt: s.deletedAt ?? null,
    })),
  );

  return {
    project: dbResult.project,
    samples: dbResult.samples,
    selectableReferences: dbResult.selectableReferences,
    readiness
  };
}
