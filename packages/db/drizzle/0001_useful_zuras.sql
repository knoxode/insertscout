ALTER TABLE "user" ADD COLUMN "roles" text[] DEFAULT ARRAY['user']::text[] NOT NULL;--> statement-breakpoint
UPDATE "user" SET "roles" = ARRAY["role"]::text[] WHERE "role" <> 'user';