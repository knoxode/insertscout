import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import * as relations from "./relations";

type AppSchema = typeof schema & typeof relations;
export type Db = NodePgDatabase<AppSchema>;

let dbInstance: Db | undefined;

const LOCAL_DB_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "db",
  "postgres",
]);

/**
 * Development must never point at production. The deploy images run with
 * NODE_ENV=production, so this guard only applies to local tooling.
 */
function assertLocalDevelopmentDatabase(connectionString: string): void {
  if (process.env.NODE_ENV === "production") return;
  if (process.env.ALLOW_REMOTE_DEV_DB === "1") return;

  let host: string;
  try {
    host = new URL(connectionString).hostname;
  } catch {
    return;
  }

  if (LOCAL_DB_HOSTS.has(host) || host.endsWith(".local")) return;

  throw new Error(
    `Refusing to connect to remote database "${host}" outside production. ` +
      "Start local services with ./scripts/dev-services.sh, or set " +
      "ALLOW_REMOTE_DEV_DB=1 for a throwaway remote database.",
  );
}

function createDb(): Db {
  // build-time escape hatch
  if (process.env.SKIP_DB_INIT === "1") {
    throw new Error("DB init skipped");
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not defined");
  }

  assertLocalDevelopmentDatabase(connectionString);

  const pool = new Pool({ connectionString });

  // Idle clients emit 'error' when Postgres restarts or is shut down. Without a
  // listener Node treats that as an uncaughtException and exits the process.
  // Keep the server alive; the pool opens fresh connections on the next query.
  pool.on("error", (error) => {
    console.error("Postgres pool error:", error.message);
  });

  return drizzle(pool, {
    schema: {
      ...schema,
      ...relations,
    },
  }) as Db;
}

export const db: Db = new Proxy({} as Db, {
  get(_target, prop, receiver) {
    if (!dbInstance) {
      dbInstance = createDb();
    }

    const value = Reflect.get(dbInstance, prop, receiver);
    return typeof value === "function" ? value.bind(dbInstance) : value;
  },
}) as Db;
