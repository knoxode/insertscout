-- Current sql file was generated after introspecting the database
-- If you want to run this migration please uncomment this code before executing migrations
/*
CREATE TYPE "public"."annotation_format" AS ENUM('GTF', 'GFF3', 'BED');--> statement-breakpoint
CREATE TYPE "public"."artifact_type" AS ENUM('TDNA_BAM', 'GENOME_BAM', 'LOG', 'QC_REPORT', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."assembly_kind" AS ENUM('GENOME', 'TDNA');--> statement-breakpoint
CREATE TYPE "public"."job_run_status" AS ENUM('RUNNING', 'FAILED', 'COMPLETED');--> statement-breakpoint
CREATE TYPE "public"."job_status" AS ENUM('PENDING', 'RUNNING', 'FAILED', 'COMPLETED');--> statement-breakpoint
CREATE TYPE "public"."project_status" AS ENUM('ACTIVE', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."reference_provenance" AS ENUM('SYSTEM', 'USER', 'EXTERNAL');--> statement-breakpoint
CREATE TYPE "public"."reference_scope" AS ENUM('GLOBAL', 'PRIVATE');--> statement-breakpoint
CREATE TYPE "public"."upload_status" AS ENUM('UPLOADING', 'READY', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."upload_type" AS ENUM('READS_FASTQ', 'GENOME_FASTA', 'GENOME_ANNOTATION', 'TDNA_FASTA');--> statement-breakpoint
CREATE TABLE "genome_annotations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assembly_id" uuid NOT NULL,
	"name" text NOT NULL,
	"version" text,
	"format" "annotation_format" NOT NULL,
	"annotation_path" text NOT NULL,
	"checksum" text,
	"provenance" "reference_provenance" NOT NULL,
	"scope" "reference_scope" NOT NULL,
	"owner_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_key" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"provider_account_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"expires_at" integer,
	"token_type" text,
	"scope" text,
	"id_token" text,
	"session_state" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "accounts_provider_provider_account_id_key" UNIQUE("provider","provider_account_id")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"session_token" text NOT NULL,
	"expires" timestamp with time zone NOT NULL,
	CONSTRAINT "sessions_session_token_key" UNIQUE("session_token")
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"status" "project_status" DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "uploads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"type" "upload_type" NOT NULL,
	"original_filename" text NOT NULL,
	"stored_path" text NOT NULL,
	"file_size_bytes" bigint NOT NULL,
	"checksum" text,
	"status" "upload_status" DEFAULT 'UPLOADING' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "genome_assemblies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"version" text NOT NULL,
	"species" text,
	"kind" "assembly_kind" NOT NULL,
	"provenance" "reference_provenance" NOT NULL,
	"scope" "reference_scope" NOT NULL,
	"owner_user_id" uuid,
	"fasta_path" text NOT NULL,
	"index_path" text,
	"remote_uri" text,
	"checksum" text,
	"is_locked" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assembly_scope_rule" CHECK (((provenance = 'SYSTEM'::reference_provenance) AND (scope = 'GLOBAL'::reference_scope) AND (owner_user_id IS NULL)) OR ((provenance = 'EXTERNAL'::reference_provenance) AND (scope = 'GLOBAL'::reference_scope) AND (owner_user_id IS NULL)) OR ((provenance = 'USER'::reference_provenance) AND (scope = 'PRIVATE'::reference_scope) AND (owner_user_id IS NOT NULL)))
);
--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"upload_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"status" "job_status" DEFAULT 'PENDING' NOT NULL,
	"tdna_assembly_id" uuid NOT NULL,
	"genome_assembly_id" uuid NOT NULL,
	"annotation_id" uuid,
	"parameters_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"priority" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "job_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"status" "job_run_status" DEFAULT 'RUNNING' NOT NULL,
	"worker_id" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"heartbeat_at" timestamp with time zone DEFAULT now() NOT NULL,
	"exit_code" integer,
	"log_path" text
);
--> statement-breakpoint
CREATE TABLE "artifacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_run_id" uuid NOT NULL,
	"type" "artifact_type" NOT NULL,
	"path" text NOT NULL,
	"size_bytes" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD CONSTRAINT "genome_annotations_assembly_id_fkey" FOREIGN KEY ("assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD CONSTRAINT "genome_annotations_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "uploads" ADD CONSTRAINT "uploads_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "uploads" ADD CONSTRAINT "uploads_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_assemblies" ADD CONSTRAINT "genome_assemblies_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_upload_id_fkey" FOREIGN KEY ("upload_id") REFERENCES "public"."uploads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_tdna_assembly_id_fkey" FOREIGN KEY ("tdna_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_genome_assembly_id_fkey" FOREIGN KEY ("genome_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_annotation_id_fkey" FOREIGN KEY ("annotation_id") REFERENCES "public"."genome_annotations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_runs" ADD CONSTRAINT "job_runs_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artifacts" ADD CONSTRAINT "artifacts_job_run_id_fkey" FOREIGN KEY ("job_run_id") REFERENCES "public"."job_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_genome_annotations_assembly" ON "genome_annotations" USING btree ("assembly_id" uuid_ops);--> statement-breakpoint
CREATE INDEX "idx_genome_annotations_owner" ON "genome_annotations" USING btree ("owner_user_id" uuid_ops);--> statement-breakpoint
CREATE INDEX "idx_projects_user_id" ON "projects" USING btree ("user_id" uuid_ops);--> statement-breakpoint
CREATE INDEX "idx_uploads_project_id" ON "uploads" USING btree ("project_id" uuid_ops);--> statement-breakpoint
CREATE INDEX "idx_uploads_user_id" ON "uploads" USING btree ("user_id" uuid_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "idx_genome_assemblies_name_version" ON "genome_assemblies" USING btree ("name" text_ops,"version" text_ops);--> statement-breakpoint
CREATE INDEX "idx_genome_assemblies_owner" ON "genome_assemblies" USING btree ("owner_user_id" uuid_ops);--> statement-breakpoint
CREATE INDEX "idx_jobs_priority_created" ON "jobs" USING btree ("priority" int4_ops,"created_at" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_jobs_status" ON "jobs" USING btree ("status" enum_ops);--> statement-breakpoint
CREATE INDEX "idx_job_runs_heartbeat" ON "job_runs" USING btree ("heartbeat_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "idx_job_runs_job_id" ON "job_runs" USING btree ("job_id" uuid_ops);--> statement-breakpoint
CREATE INDEX "idx_job_runs_status" ON "job_runs" USING btree ("status" enum_ops);--> statement-breakpoint
CREATE INDEX "idx_artifacts_job_run_id" ON "artifacts" USING btree ("job_run_id" uuid_ops);--> statement-breakpoint
CREATE INDEX "idx_artifacts_type" ON "artifacts" USING btree ("type" enum_ops);
*/