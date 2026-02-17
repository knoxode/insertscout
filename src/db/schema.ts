import { pgTable, index, foreignKey, uuid, text, timestamp, unique, boolean, integer, bigint, uniqueIndex, check, jsonb, pgEnum } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

export const annotationFormat = pgEnum("annotation_format", ['GTF', 'GFF3', 'BED'])
export const artifactType = pgEnum("artifact_type", ['TDNA_BAM', 'GENOME_BAM', 'LOG', 'QC_REPORT', 'OTHER'])
export const assemblyKind = pgEnum("assembly_kind", ['GENOME', 'TDNA'])
export const jobRunStatus = pgEnum("job_run_status", ['RUNNING', 'FAILED', 'COMPLETED'])
export const jobStatus = pgEnum("job_status", ['PENDING', 'RUNNING', 'FAILED', 'COMPLETED'])
export const projectStatus = pgEnum("project_status", ['ACTIVE', 'ARCHIVED'])
export const referenceProvenance = pgEnum("reference_provenance", ['SYSTEM', 'USER', 'EXTERNAL'])
export const referenceScope = pgEnum("reference_scope", ['GLOBAL', 'PRIVATE'])
export const uploadStatus = pgEnum("upload_status", ['UPLOADING', 'READY', 'FAILED'])
export const uploadType = pgEnum("upload_type", ['READS_FASTQ', 'GENOME_FASTA', 'GENOME_ANNOTATION', 'TDNA_FASTA'])


export const genomeAnnotations = pgTable("genome_annotations", {
  id: uuid().defaultRandom().primaryKey().notNull(),
  assemblyId: uuid("assembly_id").notNull(),
  name: text().notNull(),
  version: text(),
  format: annotationFormat().notNull(),
  annotationPath: text("annotation_path").notNull(),
  checksum: text(),
  provenance: referenceProvenance().notNull(),
  scope: referenceScope().notNull(),
  ownerUserId: uuid("owner_user_id"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
  index("idx_genome_annotations_assembly").using("btree", table.assemblyId.asc().nullsLast().op("uuid_ops")),
  index("idx_genome_annotations_owner").using("btree", table.ownerUserId.asc().nullsLast().op("uuid_ops")),
  foreignKey({
    columns: [table.assemblyId],
    foreignColumns: [genomeAssemblies.id],
    name: "genome_annotations_assembly_id_fkey"
  }).onDelete("cascade"),
  foreignKey({
    columns: [table.ownerUserId],
    foreignColumns: [users.id],
    name: "genome_annotations_owner_user_id_fkey"
  }).onDelete("cascade"),
]);

export const users = pgTable("users", {
  id: uuid().defaultRandom().primaryKey().notNull(),
  email: text().notNull(),
  name: text(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
  unique("users_email_key").on(table.email),
]);

export const accounts = pgTable("accounts", {
  id: uuid().defaultRandom().primaryKey().notNull(),
  userId: uuid("user_id").notNull(),
  provider: text().notNull(),
  providerAccountId: text("provider_account_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  expiresAt: integer("expires_at"),
  tokenType: text("token_type"),
  scope: text(),
  idToken: text("id_token"),
  sessionState: text("session_state"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
  foreignKey({
    columns: [table.userId],
    foreignColumns: [users.id],
    name: "accounts_user_id_fkey"
  }).onDelete("cascade"),
  unique("accounts_provider_provider_account_id_key").on(table.provider, table.providerAccountId),
]);

export const sessions = pgTable("sessions", {
  id: uuid().defaultRandom().primaryKey().notNull(),
  userId: uuid("user_id").notNull(),
  sessionToken: text("session_token").notNull(),
  expires: timestamp({ withTimezone: true, mode: 'string' }).notNull(),
}, (table) => [
  foreignKey({
    columns: [table.userId],
    foreignColumns: [users.id],
    name: "sessions_user_id_fkey"
  }).onDelete("cascade"),
  unique("sessions_session_token_key").on(table.sessionToken),
]);

export const projects = pgTable("projects", {
  id: uuid().defaultRandom().primaryKey().notNull(),
  userId: uuid("user_id").notNull(),
  name: text().notNull(),
  description: text(),
  status: projectStatus().default('ACTIVE').notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
  index("idx_projects_user_id").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
  foreignKey({
    columns: [table.userId],
    foreignColumns: [users.id],
    name: "projects_user_id_fkey"
  }).onDelete("cascade"),
]);

export const uploads = pgTable("uploads", {
  id: uuid().defaultRandom().primaryKey().notNull(),
  userId: uuid("user_id").notNull(),
  projectId: uuid("project_id").notNull(),
  type: uploadType().notNull(),
  originalFilename: text("original_filename").notNull(),
  storedPath: text("stored_path").notNull(),
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  fileSizeBytes: bigint("file_size_bytes", { mode: "number" }).notNull(),
  checksum: text(),
  status: uploadStatus().default('UPLOADING').notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
  index("idx_uploads_project_id").using("btree", table.projectId.asc().nullsLast().op("uuid_ops")),
  index("idx_uploads_user_id").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
  foreignKey({
    columns: [table.userId],
    foreignColumns: [users.id],
    name: "uploads_user_id_fkey"
  }).onDelete("cascade"),
  foreignKey({
    columns: [table.projectId],
    foreignColumns: [projects.id],
    name: "uploads_project_id_fkey"
  }).onDelete("cascade"),
]);

export const genomeAssemblies = pgTable("genome_assemblies", {
  id: uuid().defaultRandom().primaryKey().notNull(),
  name: text().notNull(),
  version: text().notNull(),
  species: text(),
  kind: assemblyKind().notNull(),
  provenance: referenceProvenance().notNull(),
  scope: referenceScope().notNull(),
  ownerUserId: uuid("owner_user_id"),
  fastaPath: text("fasta_path").notNull(),
  indexPath: text("index_path"),
  remoteUri: text("remote_uri"),
  checksum: text(),
  isLocked: boolean("is_locked").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("idx_genome_assemblies_name_version").using("btree", table.name.asc().nullsLast().op("text_ops"), table.version.asc().nullsLast().op("text_ops")),
  index("idx_genome_assemblies_owner").using("btree", table.ownerUserId.asc().nullsLast().op("uuid_ops")),
  foreignKey({
    columns: [table.ownerUserId],
    foreignColumns: [users.id],
    name: "genome_assemblies_owner_user_id_fkey"
  }).onDelete("cascade"),
  check("assembly_scope_rule", sql`((provenance = 'SYSTEM'::reference_provenance) AND (scope = 'GLOBAL'::reference_scope) AND (owner_user_id IS NULL)) OR ((provenance = 'EXTERNAL'::reference_provenance) AND (scope = 'GLOBAL'::reference_scope) AND (owner_user_id IS NULL)) OR ((provenance = 'USER'::reference_provenance) AND (scope = 'PRIVATE'::reference_scope) AND (owner_user_id IS NOT NULL))`),
]);

export const jobs = pgTable("jobs", {
  id: uuid().defaultRandom().primaryKey().notNull(),
  uploadId: uuid("upload_id").notNull(),
  projectId: uuid("project_id").notNull(),
  status: jobStatus().default('PENDING').notNull(),
  tdnaAssemblyId: uuid("tdna_assembly_id").notNull(),
  genomeAssemblyId: uuid("genome_assembly_id").notNull(),
  annotationId: uuid("annotation_id"),
  parametersJson: jsonb("parameters_json").default({}).notNull(),
  priority: integer().default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
  startedAt: timestamp("started_at", { withTimezone: true, mode: 'string' }),
  finishedAt: timestamp("finished_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
  index("idx_jobs_priority_created").using("btree", table.priority.desc().nullsFirst().op("timestamptz_ops"), table.createdAt.asc().nullsLast().op("timestamptz_ops")),
  index("idx_jobs_status").using("btree", table.status.asc().nullsLast().op("enum_ops")),
  foreignKey({
    columns: [table.uploadId],
    foreignColumns: [uploads.id],
    name: "jobs_upload_id_fkey"
  }).onDelete("cascade"),
  foreignKey({
    columns: [table.projectId],
    foreignColumns: [projects.id],
    name: "jobs_project_id_fkey"
  }).onDelete("cascade"),
  foreignKey({
    columns: [table.tdnaAssemblyId],
    foreignColumns: [genomeAssemblies.id],
    name: "jobs_tdna_assembly_id_fkey"
  }),
  foreignKey({
    columns: [table.genomeAssemblyId],
    foreignColumns: [genomeAssemblies.id],
    name: "jobs_genome_assembly_id_fkey"
  }),
  foreignKey({
    columns: [table.annotationId],
    foreignColumns: [genomeAnnotations.id],
    name: "jobs_annotation_id_fkey"
  }),
]);

export const jobRuns = pgTable("job_runs", {
  id: uuid().defaultRandom().primaryKey().notNull(),
  jobId: uuid("job_id").notNull(),
  status: jobRunStatus().default('RUNNING').notNull(),
  workerId: text("worker_id").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
  finishedAt: timestamp("finished_at", { withTimezone: true, mode: 'string' }),
  heartbeatAt: timestamp("heartbeat_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
  exitCode: integer("exit_code"),
  logPath: text("log_path"),
}, (table) => [
  index("idx_job_runs_heartbeat").using("btree", table.heartbeatAt.asc().nullsLast().op("timestamptz_ops")),
  index("idx_job_runs_job_id").using("btree", table.jobId.asc().nullsLast().op("uuid_ops")),
  index("idx_job_runs_status").using("btree", table.status.asc().nullsLast().op("enum_ops")),
  foreignKey({
    columns: [table.jobId],
    foreignColumns: [jobs.id],
    name: "job_runs_job_id_fkey"
  }).onDelete("cascade"),
]);

export const artifacts = pgTable("artifacts", {
  id: uuid().defaultRandom().primaryKey().notNull(),
  jobRunId: uuid("job_run_id").notNull(),
  type: artifactType().notNull(),
  path: text().notNull(),
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  sizeBytes: bigint("size_bytes", { mode: "number" }),
  createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
  index("idx_artifacts_job_run_id").using("btree", table.jobRunId.asc().nullsLast().op("uuid_ops")),
  index("idx_artifacts_type").using("btree", table.type.asc().nullsLast().op("enum_ops")),
  foreignKey({
    columns: [table.jobRunId],
    foreignColumns: [jobRuns.id],
    name: "artifacts_job_run_id_fkey"
  }).onDelete("cascade"),
]);
