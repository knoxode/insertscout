CREATE TYPE "public"."annotation_format" AS ENUM('GTF', 'GFF3', 'BED');--> statement-breakpoint
CREATE TYPE "public"."index_status" AS ENUM('RETRYING', 'PENDING', 'RUNNING', 'FAILED', 'COMPLETED');--> statement-breakpoint
CREATE TYPE "public"."artifact_type" AS ENUM('BAM', 'BAI', 'INSERTION_JSON', 'MANIFEST', 'LOG', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."assembly_kind" AS ENUM('GENOME', 'TDNA');--> statement-breakpoint
CREATE TYPE "public"."combined_reference_status" AS ENUM('BUILDING', 'READY', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."job_run_status" AS ENUM('RUNNING', 'FAILED', 'COMPLETED');--> statement-breakpoint
CREATE TYPE "public"."job_status" AS ENUM('RETRYING', 'PENDING', 'RUNNING', 'FAILED', 'COMPLETED');--> statement-breakpoint
CREATE TYPE "public"."project_status" AS ENUM('ARCHIVED', 'DRAFT', 'ANALYSIS_RUNNING', 'ANALYSIS_COMPLETE', 'ANALYSIS_FAILED');--> statement-breakpoint
CREATE TYPE "public"."reference_provenance" AS ENUM('SYSTEM', 'USER', 'EXTERNAL');--> statement-breakpoint
CREATE TYPE "public"."reference_scope" AS ENUM('GLOBAL', 'PRIVATE');--> statement-breakpoint
CREATE TYPE "public"."reference_upload_type" AS ENUM('GENOME_FASTA', 'GENOME_ANNOTATION', 'TDNA_FASTA');--> statement-breakpoint
CREATE TYPE "public"."upload_status" AS ENUM('UPLOADING', 'READY', 'FAILED', 'DELETING', 'DELETED');--> statement-breakpoint
CREATE TYPE "public"."user_email_preference" AS ENUM('in', 'out');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('user', 'admin');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "artifacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_run_id" uuid NOT NULL,
	"type" "artifact_type" NOT NULL,
	"path" text NOT NULL,
	"size_bytes" bigint,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "combined_fasta_cache" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"genome_assembly_id" uuid NOT NULL,
	"plasmid_assembly_id" uuid NOT NULL,
	"checksum" text NOT NULL,
	"fasta_path" text NOT NULL,
	"fasta_index_path" text NOT NULL,
	"cassette_length" integer NOT NULL,
	"original_plasmid_length" integer NOT NULL,
	"backbone_start" integer NOT NULL,
	"plasmid_rotation_offset" integer NOT NULL,
	"status" "combined_reference_status" NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "genome_annotations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_upload_id" uuid,
	"assembly_id" uuid NOT NULL,
	"name" text NOT NULL,
	"version" text,
	"format" "annotation_format" NOT NULL,
	"annotation_path" text NOT NULL,
	"index_path" text,
	"index_status" "index_status" DEFAULT 'PENDING' NOT NULL,
	"index_error" text,
	"index_started_at" timestamp,
	"indexed_at" timestamp,
	"checksum" text NOT NULL,
	"provenance" "reference_provenance" NOT NULL,
	"scope" "reference_scope" NOT NULL,
	"owner_user_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "genome_assemblies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_upload_id" uuid,
	"name" text NOT NULL,
	"version" text NOT NULL,
	"species" text,
	"kind" "assembly_kind" NOT NULL,
	"provenance" "reference_provenance" NOT NULL,
	"scope" "reference_scope" NOT NULL,
	"owner_user_id" text,
	"fasta_path" text NOT NULL,
	"index_path" text,
	"remote_uri" text,
	"checksum" text NOT NULL,
	"is_locked" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "job_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"status" "job_run_status" DEFAULT 'RUNNING' NOT NULL,
	"worker_id" text NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"finished_at" timestamp,
	"deleted_at" timestamp,
	"heartbeat_at" timestamp DEFAULT now() NOT NULL,
	"error_message" text,
	"exit_code" integer,
	"log_path" text
);
--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sample_upload_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"status" "job_status" DEFAULT 'PENDING' NOT NULL,
	"tdna_assembly_id" uuid,
	"genome_assembly_id" uuid NOT NULL,
	"annotation_id" uuid,
	"parameters_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"priority" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"started_at" timestamp,
	"deleted_at" timestamp,
	"finished_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"status" "project_status" DEFAULT 'DRAFT' NOT NULL,
	"genome_assembly_id" uuid,
	"tdna_assembly_id" uuid,
	"annotation_id" uuid,
	"parameters_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp,
	"retention_expires_at" timestamp,
	"deletion_requested_at" timestamp,
	"deleted_at" timestamp,
	"failed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "reference_uploads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"type" "reference_upload_type" NOT NULL,
	"original_filename" text NOT NULL,
	"stored_path" text NOT NULL,
	"file_size_bytes" bigint NOT NULL,
	"checksum" text,
	"status" "upload_status" DEFAULT 'UPLOADING' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"retention_expires_at" timestamp NOT NULL,
	"deletion_requested_at" timestamp,
	"deleted_at" timestamp,
	CONSTRAINT "reference_uploads_retention_check" CHECK (retention_expires_at > created_at)
);
--> statement-breakpoint
CREATE TABLE "sample_uploads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"project_id" uuid NOT NULL,
	"original_filename" text NOT NULL,
	"stored_path" text NOT NULL,
	"file_size_bytes" bigint NOT NULL,
	"checksum" text NOT NULL,
	"status" "upload_status" DEFAULT 'UPLOADING' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"retention_expires_at" timestamp NOT NULL,
	"deletion_requested_at" timestamp,
	"deleted_at" timestamp,
	CONSTRAINT "sample_uploads_retention_check" CHECK (retention_expires_at > created_at)
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"role" text DEFAULT 'user' NOT NULL,
	"user_email_preference" text DEFAULT 'in' NOT NULL,
	"onboarding_completed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artifacts" ADD CONSTRAINT "artifacts_job_run_id_job_runs_id_fk" FOREIGN KEY ("job_run_id") REFERENCES "public"."job_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "combined_fasta_cache" ADD CONSTRAINT "combined_fasta_cache_genome_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("genome_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "combined_fasta_cache" ADD CONSTRAINT "combined_fasta_cache_plasmid_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("plasmid_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD CONSTRAINT "genome_annotations_source_upload_id_reference_uploads_id_fk" FOREIGN KEY ("source_upload_id") REFERENCES "public"."reference_uploads"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD CONSTRAINT "genome_annotations_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD CONSTRAINT "genome_annotations_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_assemblies" ADD CONSTRAINT "genome_assemblies_source_upload_id_reference_uploads_id_fk" FOREIGN KEY ("source_upload_id") REFERENCES "public"."reference_uploads"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_assemblies" ADD CONSTRAINT "genome_assemblies_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_runs" ADD CONSTRAINT "job_runs_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_sample_upload_id_sample_uploads_id_fk" FOREIGN KEY ("sample_upload_id") REFERENCES "public"."sample_uploads"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_tdna_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("tdna_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_genome_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("genome_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_annotation_id_genome_annotations_id_fk" FOREIGN KEY ("annotation_id") REFERENCES "public"."genome_annotations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_genome_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("genome_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_tdna_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("tdna_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_annotation_id_genome_annotations_id_fk" FOREIGN KEY ("annotation_id") REFERENCES "public"."genome_annotations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sample_uploads" ADD CONSTRAINT "sample_uploads_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sample_uploads" ADD CONSTRAINT "sample_uploads_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_combined_fasta_unique" ON "combined_fasta_cache" USING btree ("genome_assembly_id","plasmid_assembly_id");--> statement-breakpoint
CREATE INDEX "idx_genome_annotations_assembly" ON "genome_annotations" USING btree ("assembly_id");--> statement-breakpoint
CREATE INDEX "idx_genome_annotations_owner" ON "genome_annotations" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "idx_genome_annotations_index_status" ON "genome_annotations" USING btree ("index_status");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_genome_assemblies_owner_name_version" ON "genome_assemblies" USING btree ("owner_user_id","name","version");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_genome_assemblies_user_checksum" ON "genome_assemblies" USING btree ("owner_user_id","checksum") WHERE owner_user_id IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "idx_genome_assemblies_global_checksum" ON "genome_assemblies" USING btree ("checksum") WHERE owner_user_id IS NULL;--> statement-breakpoint
CREATE INDEX "idx_genome_assemblies_owner" ON "genome_assemblies" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "idx_projects_user_id" ON "projects" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reference_uploads_user_id" ON "reference_uploads" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reference_uploads_retention" ON "reference_uploads" USING btree ("retention_expires_at");--> statement-breakpoint
CREATE INDEX "idx_reference_uploads_deleted_at" ON "reference_uploads" USING btree ("deleted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_reference_uploads_user_type_checksum" ON "reference_uploads" USING btree ("user_id","type","checksum");--> statement-breakpoint
CREATE INDEX "idx_sample_uploads_user_id" ON "sample_uploads" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_sample_uploads_project_id" ON "sample_uploads" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "idx_sample_uploads_retention" ON "sample_uploads" USING btree ("retention_expires_at");--> statement-breakpoint
CREATE INDEX "idx_sample_uploads_deleted_at" ON "sample_uploads" USING btree ("deleted_at");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");