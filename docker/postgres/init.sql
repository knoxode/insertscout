-- Runs only on a fresh Postgres data volume.
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Separate database for automated tests.
CREATE DATABASE insertscout_test;
