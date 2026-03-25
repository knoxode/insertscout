import { db, genomeAnnotations } from "@insertscout/db";
import { genomeAssemblies, projects, sampleUploads } from "../../schema";
import { and, eq, isNull, or } from "drizzle-orm";
export async function getDraftProjectAggregateDB(projectId, userId) {
    // 1) Project (also enforces ownership)
    const projectRows = await db
        .select({
        id: projects.id,
        name: projects.name,
        description: projects.description,
        createdAt: projects.createdAt,
        status: projects.status,
        genomeAssemblyId: projects.genomeAssemblyId,
        tdnaAssemblyId: projects.tdnaAssemblyId,
        annotationId: projects.annotationId,
        parametersJson: projects.parametersJson,
    })
        .from(projects)
        .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
        .limit(1);
    const project = projectRows[0];
    if (!project) {
        throw new Error("Project not found.");
    }
    // 2), 3), 4) can run in parallel
    const [samples, assemblies, annotations] = await Promise.all([
        db
            .select({
            id: sampleUploads.id,
            originalFilename: sampleUploads.originalFilename,
            status: sampleUploads.status,
            fileSizeBytes: sampleUploads.fileSizeBytes,
            createdAt: sampleUploads.createdAt,
            deletedAt: sampleUploads.deletedAt,
        })
            .from(sampleUploads)
            .where(and(eq(sampleUploads.projectId, projectId), isNull(sampleUploads.deletedAt))),
        db
            .select({
            id: genomeAssemblies.id,
            name: genomeAssemblies.name,
            version: genomeAssemblies.version,
            kind: genomeAssemblies.kind,
            ownerUserId: genomeAssemblies.ownerUserId,
            scope: genomeAssemblies.scope,
        })
            .from(genomeAssemblies)
            .where(and(eq(genomeAssemblies.isLocked, false), or(eq(genomeAssemblies.ownerUserId, userId), eq(genomeAssemblies.scope, "GLOBAL")))),
        db
            .select({
            id: genomeAnnotations.id,
            name: genomeAnnotations.name,
            version: genomeAnnotations.version,
            assemblyId: genomeAnnotations.assemblyId,
        })
            .from(genomeAnnotations),
    ]);
    const sampleSummaries = samples.map((s) => ({
        id: s.id,
        status: s.status,
        deletedAt: s.deletedAt,
    }));
    const genomeAssembliesOptions = assemblies
        .filter((a) => a.kind === "GENOME")
        .map((a) => ({
        id: a.id,
        name: a.name,
        version: a.version,
    }));
    const tdnaAssembliesOptions = assemblies
        .filter((a) => a.kind === "TDNA")
        .map((a) => ({
        id: a.id,
        name: a.name,
        version: a.version,
    }));
    const annotationOptions = annotations.map((a) => ({
        id: a.id,
        name: a.name,
        version: a.version,
        assemblyId: a.assemblyId,
    }));
    const aggregate = {
        id: project.id,
        status: project.status,
        configuration: {
            genomeAssemblyId: project.genomeAssemblyId,
            tdnaAssemblyId: project.tdnaAssemblyId,
            annotationId: project.annotationId,
            parametersJson: project.parametersJson,
        },
    };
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
            deletedAt: s.deletedAt
        })),
        selectableReferences: {
            genomeAssemblies: genomeAssembliesOptions,
            tdnaAssemblies: tdnaAssembliesOptions,
            annotations: annotationOptions,
        },
    };
}
