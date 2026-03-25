export declare const userRelations: import("drizzle-orm").Relations<"user", {
    sessions: import("drizzle-orm").Many<"session">;
    accounts: import("drizzle-orm").Many<"account">;
    projects: import("drizzle-orm").Many<"projects">;
    sampleUploads: import("drizzle-orm").Many<"sample_uploads">;
    referenceUploads: import("drizzle-orm").Many<"reference_uploads">;
    genomeAnnotations: import("drizzle-orm").Many<"genome_annotations">;
    genomeAssemblies: import("drizzle-orm").Many<"genome_assemblies">;
}>;
export declare const sessionRelations: import("drizzle-orm").Relations<"session", {
    user: import("drizzle-orm").One<"user", true>;
}>;
export declare const accountRelations: import("drizzle-orm").Relations<"account", {
    user: import("drizzle-orm").One<"user", true>;
}>;
export declare const verificationRelations: import("drizzle-orm").Relations<"verification", {}>;
export declare const projectsRelations: import("drizzle-orm").Relations<"projects", {
    user: import("drizzle-orm").One<"user", true>;
    sampleUploads: import("drizzle-orm").Many<"sample_uploads">;
    jobs: import("drizzle-orm").Many<"jobs">;
}>;
export declare const sampleUploadsRelations: import("drizzle-orm").Relations<"sample_uploads", {
    user: import("drizzle-orm").One<"user", true>;
    project: import("drizzle-orm").One<"projects", true>;
    jobs: import("drizzle-orm").Many<"jobs">;
}>;
export declare const referenceUploadsRelations: import("drizzle-orm").Relations<"reference_uploads", {
    user: import("drizzle-orm").One<"user", true>;
    genomeAssemblies: import("drizzle-orm").Many<"genome_assemblies">;
    genomeAnnotations: import("drizzle-orm").Many<"genome_annotations">;
}>;
export declare const genomeAssembliesRelations: import("drizzle-orm").Relations<"genome_assemblies", {
    genomeAnnotations: import("drizzle-orm").Many<"genome_annotations">;
    user: import("drizzle-orm").One<"user", false>;
    sourceUpload: import("drizzle-orm").One<"reference_uploads", false>;
    jobs_tdnaAssemblyId: import("drizzle-orm").Many<"jobs">;
    jobs_genomeAssemblyId: import("drizzle-orm").Many<"jobs">;
}>;
export declare const genomeAnnotationsRelations: import("drizzle-orm").Relations<"genome_annotations", {
    genomeAssembly: import("drizzle-orm").One<"genome_assemblies", true>;
    user: import("drizzle-orm").One<"user", false>;
    sourceUpload: import("drizzle-orm").One<"reference_uploads", false>;
    jobs: import("drizzle-orm").Many<"jobs">;
}>;
export declare const jobsRelations: import("drizzle-orm").Relations<"jobs", {
    sampleUpload: import("drizzle-orm").One<"sample_uploads", true>;
    project: import("drizzle-orm").One<"projects", true>;
    genomeAssembly_tdnaAssemblyId: import("drizzle-orm").One<"genome_assemblies", false>;
    genomeAssembly_genomeAssemblyId: import("drizzle-orm").One<"genome_assemblies", true>;
    genomeAnnotation: import("drizzle-orm").One<"genome_annotations", false>;
    jobRuns: import("drizzle-orm").Many<"job_runs">;
}>;
export declare const jobRunsRelations: import("drizzle-orm").Relations<"job_runs", {
    job: import("drizzle-orm").One<"jobs", true>;
    artifacts: import("drizzle-orm").Many<"artifacts">;
}>;
export declare const artifactsRelations: import("drizzle-orm").Relations<"artifacts", {
    jobRun: import("drizzle-orm").One<"job_runs", true>;
}>;
