import { relations } from "drizzle-orm/relations";
import { genomeAssemblies, genomeAnnotations, users, accounts, sessions, projects, uploads, jobs, jobRuns, artifacts } from "./schema";

export const genomeAnnotationsRelations = relations(genomeAnnotations, ({one, many}) => ({
	genomeAssembly: one(genomeAssemblies, {
		fields: [genomeAnnotations.assemblyId],
		references: [genomeAssemblies.id]
	}),
	user: one(users, {
		fields: [genomeAnnotations.ownerUserId],
		references: [users.id]
	}),
	jobs: many(jobs),
}));

export const genomeAssembliesRelations = relations(genomeAssemblies, ({one, many}) => ({
	genomeAnnotations: many(genomeAnnotations),
	user: one(users, {
		fields: [genomeAssemblies.ownerUserId],
		references: [users.id]
	}),
	jobs_tdnaAssemblyId: many(jobs, {
		relationName: "jobs_tdnaAssemblyId_genomeAssemblies_id"
	}),
	jobs_genomeAssemblyId: many(jobs, {
		relationName: "jobs_genomeAssemblyId_genomeAssemblies_id"
	}),
}));

export const usersRelations = relations(users, ({many}) => ({
	genomeAnnotations: many(genomeAnnotations),
	accounts: many(accounts),
	sessions: many(sessions),
	projects: many(projects),
	uploads: many(uploads),
	genomeAssemblies: many(genomeAssemblies),
}));

export const accountsRelations = relations(accounts, ({one}) => ({
	user: one(users, {
		fields: [accounts.userId],
		references: [users.id]
	}),
}));

export const sessionsRelations = relations(sessions, ({one}) => ({
	user: one(users, {
		fields: [sessions.userId],
		references: [users.id]
	}),
}));

export const projectsRelations = relations(projects, ({one, many}) => ({
	user: one(users, {
		fields: [projects.userId],
		references: [users.id]
	}),
	uploads: many(uploads),
	jobs: many(jobs),
}));

export const uploadsRelations = relations(uploads, ({one, many}) => ({
	user: one(users, {
		fields: [uploads.userId],
		references: [users.id]
	}),
	project: one(projects, {
		fields: [uploads.projectId],
		references: [projects.id]
	}),
	jobs: many(jobs),
}));

export const jobsRelations = relations(jobs, ({one, many}) => ({
	upload: one(uploads, {
		fields: [jobs.uploadId],
		references: [uploads.id]
	}),
	project: one(projects, {
		fields: [jobs.projectId],
		references: [projects.id]
	}),
	genomeAssembly_tdnaAssemblyId: one(genomeAssemblies, {
		fields: [jobs.tdnaAssemblyId],
		references: [genomeAssemblies.id],
		relationName: "jobs_tdnaAssemblyId_genomeAssemblies_id"
	}),
	genomeAssembly_genomeAssemblyId: one(genomeAssemblies, {
		fields: [jobs.genomeAssemblyId],
		references: [genomeAssemblies.id],
		relationName: "jobs_genomeAssemblyId_genomeAssemblies_id"
	}),
	genomeAnnotation: one(genomeAnnotations, {
		fields: [jobs.annotationId],
		references: [genomeAnnotations.id]
	}),
	jobRuns: many(jobRuns),
}));

export const jobRunsRelations = relations(jobRuns, ({one, many}) => ({
	job: one(jobs, {
		fields: [jobRuns.jobId],
		references: [jobs.id]
	}),
	artifacts: many(artifacts),
}));

export const artifactsRelations = relations(artifacts, ({one}) => ({
	jobRun: one(jobRuns, {
		fields: [artifacts.jobRunId],
		references: [jobRuns.id]
	}),
}));