import { relations } from "drizzle-orm";
import { genomeAssemblies, genomeAnnotations, user, account, session, verification, projects, sampleUploads, referenceUploads, jobs, jobRuns, artifacts, } from "./schema";
/* =========================
   AUTH TABLE RELATIONS
   ========================= */
export const userRelations = relations(user, ({ many }) => ({
    sessions: many(session),
    accounts: many(account),
    projects: many(projects),
    sampleUploads: many(sampleUploads),
    referenceUploads: many(referenceUploads),
    genomeAnnotations: many(genomeAnnotations),
    genomeAssemblies: many(genomeAssemblies),
}));
export const sessionRelations = relations(session, ({ one }) => ({
    user: one(user, {
        fields: [session.userId],
        references: [user.id],
    }),
}));
export const accountRelations = relations(account, ({ one }) => ({
    user: one(user, {
        fields: [account.userId],
        references: [user.id],
    }),
}));
export const verificationRelations = relations(verification, () => ({}));
/* =========================
   DOMAIN TABLE RELATIONS
   ========================= */
export const projectsRelations = relations(projects, ({ one, many }) => ({
    user: one(user, {
        fields: [projects.userId],
        references: [user.id],
    }),
    sampleUploads: many(sampleUploads),
    jobs: many(jobs),
}));
export const sampleUploadsRelations = relations(sampleUploads, ({ one, many }) => ({
    user: one(user, {
        fields: [sampleUploads.userId],
        references: [user.id],
    }),
    project: one(projects, {
        fields: [sampleUploads.projectId],
        references: [projects.id],
    }),
    jobs: many(jobs),
}));
export const referenceUploadsRelations = relations(referenceUploads, ({ one, many }) => ({
    user: one(user, {
        fields: [referenceUploads.userId],
        references: [user.id],
    }),
    genomeAssemblies: many(genomeAssemblies),
    genomeAnnotations: many(genomeAnnotations),
}));
export const genomeAssembliesRelations = relations(genomeAssemblies, ({ one, many }) => ({
    genomeAnnotations: many(genomeAnnotations),
    user: one(user, {
        fields: [genomeAssemblies.ownerUserId],
        references: [user.id],
    }),
    sourceUpload: one(referenceUploads, {
        fields: [genomeAssemblies.sourceUploadId],
        references: [referenceUploads.id],
    }),
    jobs_tdnaAssemblyId: many(jobs, {
        relationName: "jobs_tdnaAssemblyId_genomeAssemblies_id",
    }),
    jobs_genomeAssemblyId: many(jobs, {
        relationName: "jobs_genomeAssemblyId_genomeAssemblies_id",
    }),
}));
export const genomeAnnotationsRelations = relations(genomeAnnotations, ({ one, many }) => ({
    genomeAssembly: one(genomeAssemblies, {
        fields: [genomeAnnotations.assemblyId],
        references: [genomeAssemblies.id],
    }),
    user: one(user, {
        fields: [genomeAnnotations.ownerUserId],
        references: [user.id],
    }),
    sourceUpload: one(referenceUploads, {
        fields: [genomeAnnotations.sourceUploadId],
        references: [referenceUploads.id],
    }),
    jobs: many(jobs),
}));
/* =========================
   JOB PIPELINE
   ========================= */
export const jobsRelations = relations(jobs, ({ one, many }) => ({
    sampleUpload: one(sampleUploads, {
        fields: [jobs.sampleUploadId],
        references: [sampleUploads.id],
    }),
    project: one(projects, {
        fields: [jobs.projectId],
        references: [projects.id],
    }),
    genomeAssembly_tdnaAssemblyId: one(genomeAssemblies, {
        fields: [jobs.tdnaAssemblyId],
        references: [genomeAssemblies.id],
        relationName: "jobs_tdnaAssemblyId_genomeAssemblies_id",
    }),
    genomeAssembly_genomeAssemblyId: one(genomeAssemblies, {
        fields: [jobs.genomeAssemblyId],
        references: [genomeAssemblies.id],
        relationName: "jobs_genomeAssemblyId_genomeAssemblies_id",
    }),
    genomeAnnotation: one(genomeAnnotations, {
        fields: [jobs.annotationId],
        references: [genomeAnnotations.id],
    }),
    jobRuns: many(jobRuns),
}));
export const jobRunsRelations = relations(jobRuns, ({ one, many }) => ({
    job: one(jobs, {
        fields: [jobRuns.jobId],
        references: [jobs.id],
    }),
    artifacts: many(artifacts),
}));
export const artifactsRelations = relations(artifacts, ({ one }) => ({
    jobRun: one(jobRuns, {
        fields: [artifacts.jobRunId],
        references: [jobRuns.id],
    }),
}));
