CREATE TYPE "public"."reference_upload_type" AS ENUM('GENOME_FASTA', 'GENOME_ANNOTATION', 'TDNA_FASTA');--> statement-breakpoint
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
	"checksum" text,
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
ALTER TABLE "users" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "accounts" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sessions" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "uploads" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "users" CASCADE;--> statement-breakpoint
DROP TABLE "accounts" CASCADE;--> statement-breakpoint
DROP TABLE "sessions" CASCADE;--> statement-breakpoint
DROP TABLE "uploads" CASCADE;--> statement-breakpoint
ALTER TABLE "genome_assemblies" DROP CONSTRAINT "assembly_scope_rule";--> statement-breakpoint
ALTER TABLE "genome_annotations" DROP CONSTRAINT "genome_annotations_assembly_id_fkey";
--> statement-breakpoint
ALTER TABLE "genome_annotations" DROP CONSTRAINT "genome_annotations_owner_user_id_fkey";
--> statement-breakpoint
ALTER TABLE "projects" DROP CONSTRAINT "projects_user_id_fkey";
--> statement-breakpoint
ALTER TABLE "genome_assemblies" DROP CONSTRAINT "genome_assemblies_owner_user_id_fkey";
--> statement-breakpoint
ALTER TABLE "jobs" DROP CONSTRAINT "jobs_upload_id_fkey";
--> statement-breakpoint
ALTER TABLE "jobs" DROP CONSTRAINT "jobs_project_id_fkey";
--> statement-breakpoint
ALTER TABLE "jobs" DROP CONSTRAINT "jobs_tdna_assembly_id_fkey";
--> statement-breakpoint
ALTER TABLE "jobs" DROP CONSTRAINT "jobs_genome_assembly_id_fkey";
--> statement-breakpoint
ALTER TABLE "jobs" DROP CONSTRAINT "jobs_annotation_id_fkey";
--> statement-breakpoint
ALTER TABLE "job_runs" DROP CONSTRAINT "job_runs_job_id_fkey";
--> statement-breakpoint
ALTER TABLE "artifacts" DROP CONSTRAINT "artifacts_job_run_id_fkey";
--> statement-breakpoint
DROP INDEX "idx_jobs_priority_created";--> statement-breakpoint
DROP INDEX "idx_jobs_status";--> statement-breakpoint
DROP INDEX "idx_job_runs_heartbeat";--> statement-breakpoint
DROP INDEX "idx_job_runs_job_id";--> statement-breakpoint
DROP INDEX "idx_job_runs_status";--> statement-breakpoint
DROP INDEX "idx_artifacts_job_run_id";--> statement-breakpoint
DROP INDEX "idx_artifacts_type";--> statement-breakpoint
DROP INDEX "idx_genome_annotations_assembly";--> statement-breakpoint
DROP INDEX "idx_genome_annotations_owner";--> statement-breakpoint
DROP INDEX "idx_projects_user_id";--> statement-breakpoint
DROP INDEX "idx_genome_assemblies_name_version";--> statement-breakpoint
DROP INDEX "idx_genome_assemblies_owner";--> statement-breakpoint
ALTER TABLE "genome_annotations" ALTER COLUMN "owner_user_id" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "genome_annotations" ALTER COLUMN "created_at" SET DATA TYPE timestamp;--> statement-breakpoint
ALTER TABLE "genome_annotations" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "user_id" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "created_at" SET DATA TYPE timestamp;--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "genome_assemblies" ALTER COLUMN "owner_user_id" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "genome_assemblies" ALTER COLUMN "created_at" SET DATA TYPE timestamp;--> statement-breakpoint
ALTER TABLE "genome_assemblies" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "jobs" ALTER COLUMN "created_at" SET DATA TYPE timestamp;--> statement-breakpoint
ALTER TABLE "jobs" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "jobs" ALTER COLUMN "started_at" SET DATA TYPE timestamp;--> statement-breakpoint
ALTER TABLE "jobs" ALTER COLUMN "finished_at" SET DATA TYPE timestamp;--> statement-breakpoint
ALTER TABLE "job_runs" ALTER COLUMN "started_at" SET DATA TYPE timestamp;--> statement-breakpoint
ALTER TABLE "job_runs" ALTER COLUMN "started_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "job_runs" ALTER COLUMN "finished_at" SET DATA TYPE timestamp;--> statement-breakpoint
ALTER TABLE "job_runs" ALTER COLUMN "heartbeat_at" SET DATA TYPE timestamp;--> statement-breakpoint
ALTER TABLE "job_runs" ALTER COLUMN "heartbeat_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "artifacts" ALTER COLUMN "created_at" SET DATA TYPE timestamp;--> statement-breakpoint
ALTER TABLE "artifacts" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD COLUMN "source_upload_id" uuid;--> statement-breakpoint
ALTER TABLE "genome_assemblies" ADD COLUMN "source_upload_id" uuid;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "sample_upload_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sample_uploads" ADD CONSTRAINT "sample_uploads_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sample_uploads" ADD CONSTRAINT "sample_uploads_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reference_uploads_user_id" ON "reference_uploads" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reference_uploads_retention" ON "reference_uploads" USING btree ("retention_expires_at");--> statement-breakpoint
CREATE INDEX "idx_reference_uploads_deleted_at" ON "reference_uploads" USING btree ("deleted_at");--> statement-breakpoint
CREATE INDEX "idx_sample_uploads_user_id" ON "sample_uploads" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_sample_uploads_project_id" ON "sample_uploads" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "idx_sample_uploads_retention" ON "sample_uploads" USING btree ("retention_expires_at");--> statement-breakpoint
CREATE INDEX "idx_sample_uploads_deleted_at" ON "sample_uploads" USING btree ("deleted_at");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD CONSTRAINT "genome_annotations_source_upload_id_reference_uploads_id_fk" FOREIGN KEY ("source_upload_id") REFERENCES "public"."reference_uploads"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD CONSTRAINT "genome_annotations_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD CONSTRAINT "genome_annotations_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_assemblies" ADD CONSTRAINT "genome_assemblies_source_upload_id_reference_uploads_id_fk" FOREIGN KEY ("source_upload_id") REFERENCES "public"."reference_uploads"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_assemblies" ADD CONSTRAINT "genome_assemblies_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_sample_upload_id_sample_uploads_id_fk" FOREIGN KEY ("sample_upload_id") REFERENCES "public"."sample_uploads"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_tdna_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("tdna_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_genome_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("genome_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_annotation_id_genome_annotations_id_fk" FOREIGN KEY ("annotation_id") REFERENCES "public"."genome_annotations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_runs" ADD CONSTRAINT "job_runs_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artifacts" ADD CONSTRAINT "artifacts_job_run_id_job_runs_id_fk" FOREIGN KEY ("job_run_id") REFERENCES "public"."job_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_genome_annotations_assembly" ON "genome_annotations" USING btree ("assembly_id");--> statement-breakpoint
CREATE INDEX "idx_genome_annotations_owner" ON "genome_annotations" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "idx_projects_user_id" ON "projects" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_genome_assemblies_name_version" ON "genome_assemblies" USING btree ("name","version");--> statement-breakpoint
CREATE INDEX "idx_genome_assemblies_owner" ON "genome_assemblies" USING btree ("owner_user_id");--> statement-breakpoint
ALTER TABLE "jobs" DROP COLUMN "upload_id";--> statement-breakpoint
DROP TYPE "public"."upload_type";