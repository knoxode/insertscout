import {
  pgTable,
  index,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  bigint,
  uniqueIndex,
  check,
  jsonb,
  pgEnum,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/* =========================
   ENUMS
   ========================= */

export const annotationFormat = pgEnum("annotation_format", [
  "GTF",
  "GFF3",
  "BED",
]);
export const userRole = pgEnum("user_role", ["user", "admin"]);
export const userEmailPreference = pgEnum("user_email_preference", [
  "in",
  "out",
]);

export const artifactType = pgEnum("artifact_type", [
  "BAM",
  "BAI",
  "INSERTION_JSON",
  "MANIFEST",
  "LOG",
  "OTHER",
]);
export const assemblyKind = pgEnum("assembly_kind", ["GENOME", "TDNA"]);
export const jobRunStatus = pgEnum("job_run_status", [
  "RUNNING",
  "FAILED",
  "COMPLETED",
]);
export const jobStatus = pgEnum("job_status", [
  "RETRYING",
  "PENDING",
  "RUNNING",
  "FAILED",
  "COMPLETED",
]);
export const combinedReferencestatus = pgEnum("combined_reference_status", [
  "BUILDING",
  "READY",
  "FAILED",
]);
export const annotationIndexStatus = pgEnum("index_status", [
  "RETRYING",
  "PENDING",
  "RUNNING",
  "FAILED",
  "COMPLETED",
]);
export const projectStatus = pgEnum("project_status", [
  "ARCHIVED",
  "DRAFT",
  "ANALYSIS_RUNNING",
  "ANALYSIS_COMPLETE",
  "ANALYSIS_FAILED",
]);
export const referenceProvenance = pgEnum("reference_provenance", [
  "SYSTEM",
  "USER",
  "EXTERNAL",
]);
export const referenceScope = pgEnum("reference_scope", ["GLOBAL", "PRIVATE"]);
export const referenceUploadType = pgEnum("reference_upload_type", [
  "GENOME_FASTA",
  "GENOME_ANNOTATION",
  "TDNA_FASTA",
]);
export const uploadStatus = pgEnum("upload_status", [
  "UPLOADING",
  "READY",
  "FAILED",
  "DELETING",
  "DELETED",
]);

/* =========================
   BETTER AUTH TABLES
   ========================= */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: text("role").default("user").notNull(),
  // Additive role model. `role` is kept as the primary/legacy value so
  // Better Auth and older queries keep working.
  roles: text("roles")
    .array()
    .notNull()
    .default(sql`ARRAY['user']::text[]`),
  userEmailPreference: text("user_email_preference").default("in").notNull(),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

/* =========================
   DOMAIN TABLES
   ========================= */

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    status: projectStatus().default("DRAFT").notNull(),

    genomeAssemblyId: uuid("genome_assembly_id").references(
      () => genomeAssemblies.id,
    ),
    tdnaAssemblyId: uuid("tdna_assembly_id").references(
      () => genomeAssemblies.id,
    ),
    annotationId: uuid("annotation_id").references(() => genomeAnnotations.id),
    parametersJson: jsonb("parameters_json")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    completedAt: timestamp("completed_at"),
    retentionExpiresAt: timestamp("retention_expires_at"),
    deletionRequestedAt: timestamp("deletion_requested_at"),
    deletedAt: timestamp("deleted_at"),

    failedAt: timestamp("failed_at"),
  },
  (table) => [index("idx_projects_user_id").on(table.userId)],
);
/* =========================
   REFERENCES
   ========================= */

export const genomeAssemblies = pgTable(
  "genome_assemblies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceUploadId: uuid("source_upload_id").references(
      () => referenceUploads.id,
      { onDelete: "set null" },
    ),
    name: text("name").notNull(),
    version: text("version").notNull(),
    species: text("species"),
    kind: assemblyKind().notNull(),
    provenance: referenceProvenance().notNull(),
    scope: referenceScope().notNull(),
    ownerUserId: text("owner_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    fastaPath: text("fasta_path").notNull(),
    indexPath: text("index_path"),
    remoteUri: text("remote_uri"),
    checksum: text("checksum").notNull(),
    isLocked: boolean("is_locked").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    deletedAt: timestamp("deleted_at"),
  },
  (table) => [
    uniqueIndex("idx_genome_assemblies_owner_name_version").on(
      table.ownerUserId,
      table.name,
      table.version,
    ),
    uniqueIndex("idx_genome_assemblies_user_checksum")
      .on(table.ownerUserId, table.checksum)
      .where(sql`owner_user_id IS NOT NULL`),
    uniqueIndex("idx_genome_assemblies_global_checksum")
      .on(table.checksum)
      .where(sql`owner_user_id IS NULL`),
    index("idx_genome_assemblies_owner").on(table.ownerUserId),
  ],
);

export const genomeAnnotations = pgTable(
  "genome_annotations",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    sourceUploadId: uuid("source_upload_id").references(
      () => referenceUploads.id,
      { onDelete: "set null" },
    ),

    assemblyId: uuid("assembly_id")
      .notNull()
      .references(() => genomeAssemblies.id, { onDelete: "cascade" }),

    name: text("name").notNull(),
    version: text("version"),
    format: annotationFormat().notNull(),

    annotationPath: text("annotation_path").notNull(),

    indexPath: text("index_path"),
    indexStatus: annotationIndexStatus("index_status")
      .notNull()
      .default("PENDING"),

    indexError: text("index_error"),

    indexStartedAt: timestamp("index_started_at"),
    indexedAt: timestamp("indexed_at"),

    checksum: text("checksum").notNull(),
    provenance: referenceProvenance().notNull(),
    scope: referenceScope().notNull(),

    ownerUserId: text("owner_user_id").references(() => user.id, {
      onDelete: "set null",
    }),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    deletedAt: timestamp("deleted_at"),
  },
  (table) => [
    index("idx_genome_annotations_assembly").on(table.assemblyId),
    index("idx_genome_annotations_owner").on(table.ownerUserId),
    index("idx_genome_annotations_index_status").on(table.indexStatus),
  ],
);

export const combinedFastaCache = pgTable(
  "combined_fasta_cache",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    genomeAssemblyId: uuid("genome_assembly_id")
      .notNull()
      .references(() => genomeAssemblies.id, { onDelete: "cascade" }),

    plasmidAssemblyId: uuid("plasmid_assembly_id")
      .notNull()
      .references(() => genomeAssemblies.id, { onDelete: "cascade" }),

    checksum: text("checksum").notNull(),

    fastaPath: text("fasta_path").notNull(),
    fastaIndexPath: text("fasta_index_path").notNull(),

    cassetteLength: integer("cassette_length").notNull(),
    originalPlasmidLength: integer("original_plasmid_length").notNull(),
    backboneStart: integer("backbone_start").notNull(),
    plasmidRotationOffset: integer("plasmid_rotation_offset").notNull(),
    status: combinedReferencestatus().notNull(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    deletedAt: timestamp("deleted_at"),
  },
  (table) => [
    uniqueIndex("idx_combined_fasta_unique").on(
      table.genomeAssemblyId,
      table.plasmidAssemblyId,
    ),
  ],
);

/* =========================
   SAMPLE UPLOADS
   ========================= */

export const sampleUploads = pgTable(
  "sample_uploads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    originalFilename: text("original_filename").notNull(),
    storedPath: text("stored_path").notNull(),
    fileSizeBytes: bigint("file_size_bytes", { mode: "number" }).notNull(),
    checksum: text("checksum").notNull(),
    status: uploadStatus().default("UPLOADING").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),

    retentionExpiresAt: timestamp("retention_expires_at").notNull(),
    deletionRequestedAt: timestamp("deletion_requested_at"),
    deletedAt: timestamp("deleted_at"),
  },
  (table) => [
    index("idx_sample_uploads_user_id").on(table.userId),
    index("idx_sample_uploads_project_id").on(table.projectId),
    index("idx_sample_uploads_retention").on(table.retentionExpiresAt),
    index("idx_sample_uploads_deleted_at").on(table.deletedAt),
    check(
      "sample_uploads_retention_check",
      sql`retention_expires_at > created_at`,
    ),
  ],
);

/* =========================
   REFERENCE UPLOADS
   ========================= */

export const referenceUploads = pgTable(
  "reference_uploads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull(),
    type: referenceUploadType().notNull(),
    originalFilename: text("original_filename").notNull(),
    storedPath: text("stored_path").notNull(),
    fileSizeBytes: bigint("file_size_bytes", { mode: "number" }).notNull(),
    checksum: text("checksum"),
    status: uploadStatus().default("UPLOADING").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),

    retentionExpiresAt: timestamp("retention_expires_at").notNull(),
    deletionRequestedAt: timestamp("deletion_requested_at"),
    deletedAt: timestamp("deleted_at"),
  },
  (table) => [
    index("idx_reference_uploads_user_id").on(table.userId),
    index("idx_reference_uploads_retention").on(table.retentionExpiresAt),

    index("idx_reference_uploads_deleted_at").on(table.deletedAt),
    uniqueIndex("idx_reference_uploads_user_type_checksum").on(
      table.userId,
      table.type,
      table.checksum,
    ),
    check(
      "reference_uploads_retention_check",
      sql`retention_expires_at > created_at`,
    ),
  ],
);

/* =========================
   JOB PIPELINE
   ========================= */

export const jobs = pgTable("jobs", {
  id: uuid("id").defaultRandom().primaryKey(),
  sampleUploadId: uuid("sample_upload_id")
    .notNull()
    .references(() => sampleUploads.id),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id),
  status: jobStatus().default("PENDING").notNull(),
  tdnaAssemblyId: uuid("tdna_assembly_id").references(
    () => genomeAssemblies.id,
    { onDelete: "set null" },
  ),
  genomeAssemblyId: uuid("genome_assembly_id")
    .notNull()
    .references(() => genomeAssemblies.id),
  annotationId: uuid("annotation_id").references(() => genomeAnnotations.id),
  parametersJson: jsonb("parameters_json").default({}).notNull(),
  priority: integer("priority").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  startedAt: timestamp("started_at"),
  deletedAt: timestamp("deleted_at"),
  finishedAt: timestamp("finished_at"),
});

export const jobRuns = pgTable("job_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  jobId: uuid("job_id")
    .notNull()
    .references(() => jobs.id),
  status: jobRunStatus().default("RUNNING").notNull(),
  workerId: text("worker_id").notNull(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  finishedAt: timestamp("finished_at"),
  deletedAt: timestamp("deleted_at"),
  heartbeatAt: timestamp("heartbeat_at").defaultNow().notNull(),
  errorMessage: text("error_message"),
  exitCode: integer("exit_code"),
  logPath: text("log_path"),
});

export const artifacts = pgTable("artifacts", {
  id: uuid("id").defaultRandom().primaryKey(),
  jobRunId: uuid("job_run_id")
    .notNull()
    .references(() => jobRuns.id),
  type: artifactType().notNull(),
  path: text("path").notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  deletedAt: timestamp("deleted_at"),
});
