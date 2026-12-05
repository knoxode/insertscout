import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Client } from "pg";

/**
 * Mark an existing database as already containing the baseline schema.
 *
 * The repository previously had a broken migration history and development
 * databases were created with `drizzle-kit push`. This command inserts the
 * baseline migration hash into Drizzle's migrations table without running the
 * baseline SQL, so `db:migrate` can be used safely against those databases.
 *
 * Fresh/empty databases are left alone; `db:migrate` will create the schema.
 */

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.resolve(here, "../drizzle");
const journalPath = path.join(migrationsDir, "meta/_journal.json");

const journal = JSON.parse(fs.readFileSync(journalPath, "utf8")) as {
  entries: { tag: string; when: number }[];
};

const baseline = journal.entries[0];
if (!baseline) {
  throw new Error(`No migration entries found in ${journalPath}`);
}

const baselineSql = fs.readFileSync(
  path.join(migrationsDir, `${baseline.tag}.sql`),
  "utf8",
);
const baselineHash = crypto
  .createHash("sha256")
  .update(baselineSql)
  .digest("hex");

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const client = new Client({ connectionString });
await client.connect();

try {
  const { rows } = await client.query<{ table_name: string | null }>(
    `select to_regclass('public."user"') as table_name`,
  );

  if (!rows[0]?.table_name) {
    console.log(
      "No existing application schema found; db:migrate will apply the baseline.",
    );
  } else {
    await client.query(`create schema if not exists "drizzle"`);
    await client.query(`
      create table if not exists "drizzle"."__drizzle_migrations" (
        id serial primary key,
        hash text not null,
        created_at bigint
      )
    `);

    const existing = await client.query(
      `select 1 from "drizzle"."__drizzle_migrations" where hash = $1 limit 1`,
      [baselineHash],
    );

    if (existing.rowCount) {
      console.log("Baseline already stamped.");
    } else {
      await client.query(
        `insert into "drizzle"."__drizzle_migrations" ("hash", "created_at") values ($1, $2)`,
        [baselineHash, baseline.when],
      );
      console.log(`Stamped existing database with baseline ${baseline.tag}.`);
    }
  }
} finally {
  await client.end();
}
