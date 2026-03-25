import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import * as relations from "./relations";

type AppSchema = typeof schema & typeof relations;
export type Db = NodePgDatabase<AppSchema>;

let dbInstance: Db | undefined;

function createDb(): Db {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not defined");
  }

  const pool = new Pool({ connectionString });

  return drizzle(pool, {
    schema: {
      ...schema,
      ...relations,
    },
  }) as Db;
}

export const db: Db = new Proxy({} as Db, {
  get(_target, prop, receiver) {
    const realDb = (dbInstance ??= createDb());
    const value = Reflect.get(realDb, prop, receiver);
    return typeof value === "function" ? value.bind(realDb) : value;
  },
}) as Db;
