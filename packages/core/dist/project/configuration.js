import { db } from "@insertscout/db";
import { projects, genomeAssemblies, genomeAnnotations, } from "@insertscout/db/schema";
import { eq } from "drizzle-orm";
/* =========================
   Errors
   ========================= */
export class ProjectConfigurationError extends Error {
    constructor(message) {
        super(message);
        this.name = "ProjectConfigurationError";
    }
}
/* =========================
   Update Configuration
   ========================= */
export async function updateProjectConfiguration(projectId, config) {
    await db.transaction(async (tx) => {
        // 1️⃣ Fetch current project
        const project = await tx.query.projects.findFirst({
            where: eq(projects.id, projectId),
        });
        if (!project) {
            throw new ProjectConfigurationError("Project not found.");
        }
        // 2️⃣ Only editable in DRAFT
        if (project.status !== "DRAFT") {
            throw new ProjectConfigurationError("Project configuration cannot be modified unless in DRAFT state.");
        }
        // 3️⃣ Validate genome assembly exists (if provided)
        if (config.genomeAssemblyId) {
            const genome = await tx.query.genomeAssemblies.findFirst({
                where: eq(genomeAssemblies.id, config.genomeAssemblyId),
            });
            if (!genome) {
                throw new ProjectConfigurationError("Selected genome assembly does not exist.");
            }
        }
        // 4️⃣ Validate T-DNA assembly exists (if provided)
        if (config.tdnaAssemblyId) {
            const tdna = await tx.query.genomeAssemblies.findFirst({
                where: eq(genomeAssemblies.id, config.tdnaAssemblyId),
            });
            if (!tdna) {
                throw new ProjectConfigurationError("Selected T-DNA assembly does not exist.");
            }
        }
        // 5️⃣ Validate annotation belongs to selected genome (if both provided)
        if (config.annotationId) {
            const annotation = await tx.query.genomeAnnotations.findFirst({
                where: eq(genomeAnnotations.id, config.annotationId),
            });
            if (!annotation) {
                throw new ProjectConfigurationError("Selected annotation does not exist.");
            }
            if (config.genomeAssemblyId &&
                annotation.assemblyId !== config.genomeAssemblyId) {
                throw new ProjectConfigurationError("Annotation does not belong to selected genome assembly.");
            }
        }
        // 6️⃣ Persist configuration
        await tx
            .update(projects)
            .set({
            genomeAssemblyId: config.genomeAssemblyId,
            tdnaAssemblyId: config.tdnaAssemblyId,
            annotationId: config.annotationId,
            parametersJson: config.parametersJson,
        })
            .where(eq(projects.id, projectId));
    });
}
