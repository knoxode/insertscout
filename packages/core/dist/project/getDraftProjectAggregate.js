import { getDraftProjectAggregateDB } from "@insertscout/db/queries/domain";
import { computeProjectReadiness } from "./readiness";
export async function getDraftProjectAggregate(projectId, userId) {
    const dbResult = await getDraftProjectAggregateDB(projectId, userId);
    const readiness = computeProjectReadiness({
        id: dbResult.project.id,
        status: dbResult.project.status,
        configuration: dbResult.project.configuration,
    }, dbResult.samples.map((s) => ({
        id: s.id,
        status: s.status,
        deletedAt: s.deletedAt ?? null,
    })));
    return {
        project: dbResult.project,
        samples: dbResult.samples,
        selectableReferences: dbResult.selectableReferences,
        readiness
    };
}
