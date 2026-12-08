ALTER TABLE "genome_annotations" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "genome_assemblies" ADD COLUMN "deleted_at" timestamp;