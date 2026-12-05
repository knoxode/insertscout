import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Client } from "pg";

const connectionString = process.env.DATABASE_URL_TEST;
const suite = connectionString ? describe : describe.skip;

suite("test database", () => {
  let client: Client;

  beforeAll(async () => {
    client = new Client({ connectionString: connectionString! });
    await client.connect();
  });

  afterAll(async () => {
    await client?.end();
  });

  it("has the baseline migration stamped", async () => {
    const { rows } = await client.query<{ hash: string }>(
      "select hash from drizzle.__drizzle_migrations order by id",
    );
    expect(rows.length).toBeGreaterThan(0);

    const baseline = readFileSync(
      path.resolve(
        import.meta.dir,
        "../../packages/db/drizzle/0000_initial_baseline.sql",
      ),
      "utf8",
    );
    const expected = createHash("sha256").update(baseline).digest("hex");
    expect(rows[0]?.hash).toBe(expected);
  });

  it("has the core application tables", async () => {
    const { rows } = await client.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema = 'public' order by table_name",
    );
    const tables = rows.map((row) => row.table_name);

    for (const table of [
      "account",
      "artifacts",
      "genome_annotations",
      "genome_assemblies",
      "job_runs",
      "jobs",
      "projects",
      "reference_uploads",
      "sample_uploads",
      "session",
      "user",
      "verification",
    ]) {
      expect(tables).toContain(table);
    }
  });

  it("has the expected auth columns", async () => {
    const { rows } = await client.query<{ column_name: string }>(
      "select column_name from information_schema.columns where table_schema = 'public' and table_name = 'user'",
    );
    const columns = rows.map((row) => row.column_name);

    expect(columns).toContain("email");
    expect(columns).toContain("email_verified");
    expect(columns).toContain("onboarding_completed");
  });
});
