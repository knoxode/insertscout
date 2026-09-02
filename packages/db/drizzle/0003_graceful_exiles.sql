CREATE TYPE "public"."index_status" AS ENUM('RETRYING', 'PENDING', 'RUNNING', 'FAILED', 'COMPLETED');--> statement-breakpoint
CREATE TYPE "public"."combined_reference_status" AS ENUM('BUILDING', 'READY', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."user_email_preference" AS ENUM('in', 'out');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('user', 'admin');--> statement-breakpoint
ALTER TYPE "public"."job_status" ADD VALUE 'RETRYING' BEFORE 'PENDING';--> statement-breakpoint
ALTER TYPE "public"."upload_status" ADD VALUE 'DELETING';--> statement-breakpoint
ALTER TYPE "public"."upload_status" ADD VALUE 'DELETED';--> statement-breakpoint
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
ALTER TABLE "jobs" DROP CONSTRAINT "jobs_tdna_assembly_id_genome_assemblies_id_fk";
--> statement-breakpoint
ALTER TABLE "artifacts" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."artifact_type";--> statement-breakpoint
CREATE TYPE "public"."artifact_type" AS ENUM('BAM', 'BAI', 'INSERTION_JSON', 'MANIFEST', 'LOG', 'OTHER');--> statement-breakpoint
ALTER TABLE "artifacts" ALTER COLUMN "type" SET DATA TYPE "public"."artifact_type" USING "type"::"public"."artifact_type";--> statement-breakpoint
DROP INDEX "idx_genome_assemblies_name_version";--> statement-breakpoint
ALTER TABLE "genome_annotations" ALTER COLUMN "checksum" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "genome_assemblies" ALTER COLUMN "checksum" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "jobs" ALTER COLUMN "tdna_assembly_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "sample_uploads" ALTER COLUMN "checksum" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "artifacts" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD COLUMN "index_path" text;--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD COLUMN "index_status" "index_status" DEFAULT 'PENDING' NOT NULL;--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD COLUMN "index_error" text;--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD COLUMN "index_started_at" timestamp;--> statement-breakpoint
ALTER TABLE "genome_annotations" ADD COLUMN "indexed_at" timestamp;--> statement-breakpoint
ALTER TABLE "job_runs" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "job_runs" ADD COLUMN "error_message" text;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "genome_assembly_id" uuid;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "tdna_assembly_id" uuid;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "annotation_id" uuid;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "parameters_json" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "completed_at" timestamp;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "retention_expires_at" timestamp;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "deletion_requested_at" timestamp;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "failed_at" timestamp;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "role" text DEFAULT 'user' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "user_email_preference" text DEFAULT 'in' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "onboarding_completed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "combined_fasta_cache" ADD CONSTRAINT "combined_fasta_cache_genome_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("genome_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "combined_fasta_cache" ADD CONSTRAINT "combined_fasta_cache_plasmid_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("plasmid_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "idx_combined_fasta_unique" ON "combined_fasta_cache" USING btree ("genome_assembly_id","plasmid_assembly_id");--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_tdna_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("tdna_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_genome_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("genome_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_tdna_assembly_id_genome_assemblies_id_fk" FOREIGN KEY ("tdna_assembly_id") REFERENCES "public"."genome_assemblies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_annotation_id_genome_annotations_id_fk" FOREIGN KEY ("annotation_id") REFERENCES "public"."genome_annotations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_genome_annotations_index_status" ON "genome_annotations" USING btree ("index_status");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_genome_assemblies_owner_name_version" ON "genome_assemblies" USING btree ("owner_user_id","name","version");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_genome_assemblies_user_checksum" ON "genome_assemblies" USING btree ("owner_user_id","checksum") WHERE owner_user_id IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "idx_genome_assemblies_global_checksum" ON "genome_assemblies" USING btree ("checksum") WHERE owner_user_id IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "idx_reference_uploads_user_type_checksum" ON "reference_uploads" USING btree ("user_id","type","checksum");