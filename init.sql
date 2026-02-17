CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE upload_status AS ENUM ('UPLOADING', 'READY', 'FAILED');
CREATE TYPE upload_type AS ENUM ('READS_FASTQ', 'GENOME_FASTA', 'GENOME_ANNOTATION', 'TDNA_FASTA');
CREATE TYPE reference_provenance AS ENUM ('SYSTEM', 'USER', 'EXTERNAL');
CREATE TYPE reference_scope AS ENUM ('GLOBAL', 'PRIVATE');
CREATE TYPE assembly_kind AS ENUM ('GENOME', 'TDNA');
CREATE TYPE annotation_format AS ENUM ('GTF', 'GFF3', 'BED');
CREATE TYPE project_status AS ENUM ('ACTIVE', 'ARCHIVED');
CREATE TYPE job_status AS ENUM ('PENDING', 'RUNNING', 'FAILED', 'COMPLETED');
CREATE TYPE job_run_status AS ENUM ('RUNNING', 'FAILED', 'COMPLETED');
CREATE TYPE artifact_type AS ENUM ('TDNA_BAM', 'GENOME_BAM', 'LOG', 'QC_REPORT', 'OTHER');

CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE,
    name text,
    email_verified boolean NOT NULL DEFAULT false,
    image text,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE accounts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    provider text NOT NULL,
    provider_account_id text NOT NULL,

    access_token text,
    refresh_token text,
    expires_at int,
    token_type text,
    scope text,
    id_token text,
    session_state text,

    created_at timestamptz NOT NULL DEFAULT now(),

    UNIQUE(provider, provider_account_id)
);

CREATE TABLE sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token text NOT NULL UNIQUE,
    expires timestamptz NOT NULL
);

CREATE TABLE projects (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    description text,
    status project_status NOT NULL DEFAULT 'ACTIVE',
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_projects_user_id ON projects(user_id);

CREATE TABLE uploads (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,

    type upload_type NOT NULL,
    original_filename text NOT NULL,
    stored_path text NOT NULL,
    file_size_bytes bigint NOT NULL,
    checksum text,
    status upload_status NOT NULL DEFAULT 'UPLOADING',

    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_uploads_user_id ON uploads(user_id);
CREATE INDEX idx_uploads_project_id ON uploads(project_id);

CREATE TABLE genome_assemblies (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    name text NOT NULL,
    version text NOT NULL,
    species text,

    kind assembly_kind NOT NULL,

    provenance reference_provenance NOT NULL,
    scope reference_scope NOT NULL,

    owner_user_id uuid REFERENCES users(id) ON DELETE CASCADE,

    fasta_path text NOT NULL,
    index_path text,
    remote_uri text,
    checksum text,

    is_locked boolean NOT NULL DEFAULT false,

    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_genome_assemblies_owner ON genome_assemblies(owner_user_id);
CREATE UNIQUE INDEX idx_genome_assemblies_name_version ON genome_assemblies(name, version);

CREATE TABLE genome_annotations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    assembly_id uuid NOT NULL REFERENCES genome_assemblies(id) ON DELETE CASCADE,

    name text NOT NULL,
    version text,
    format annotation_format NOT NULL,

    annotation_path text NOT NULL,
    checksum text,

    provenance reference_provenance NOT NULL,
    scope reference_scope NOT NULL,

    owner_user_id uuid REFERENCES users(id) ON DELETE CASCADE,

    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_genome_annotations_assembly ON genome_annotations(assembly_id);
CREATE INDEX idx_genome_annotations_owner ON genome_annotations(owner_user_id);

CREATE TABLE jobs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    upload_id uuid NOT NULL REFERENCES uploads(id) ON DELETE CASCADE,
    project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,

    status job_status NOT NULL DEFAULT 'PENDING',

    tdna_assembly_id uuid NOT NULL REFERENCES genome_assemblies(id),
    genome_assembly_id uuid NOT NULL REFERENCES genome_assemblies(id),
    annotation_id uuid REFERENCES genome_annotations(id),

    parameters_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    priority int NOT NULL DEFAULT 0,

    created_at timestamptz NOT NULL DEFAULT now(),
    started_at timestamptz,
    finished_at timestamptz
);

CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_priority_created ON jobs(priority DESC, created_at);

CREATE TABLE job_runs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,

    status job_run_status NOT NULL DEFAULT 'RUNNING',
    worker_id text NOT NULL,

    started_at timestamptz NOT NULL DEFAULT now(),
    finished_at timestamptz,
    heartbeat_at timestamptz NOT NULL DEFAULT now(),

    exit_code int,
    log_path text
);

CREATE INDEX idx_job_runs_job_id ON job_runs(job_id);
CREATE INDEX idx_job_runs_status ON job_runs(status);
CREATE INDEX idx_job_runs_heartbeat ON job_runs(heartbeat_at);

CREATE TABLE artifacts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    job_run_id uuid NOT NULL REFERENCES job_runs(id) ON DELETE CASCADE,

    type artifact_type NOT NULL,
    path text NOT NULL,
    size_bytes bigint,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_artifacts_job_run_id ON artifacts(job_run_id);
CREATE INDEX idx_artifacts_type ON artifacts(type);

ALTER TABLE genome_assemblies ADD CONSTRAINT assembly_scope_rule
CHECK (
    (provenance = 'SYSTEM' AND scope = 'GLOBAL' AND owner_user_id IS NULL)
    OR
    (provenance = 'EXTERNAL' AND scope = 'GLOBAL' AND owner_user_id IS NULL)
    OR
    (provenance = 'USER' AND scope = 'PRIVATE' AND owner_user_id IS NOT NULL)
);
