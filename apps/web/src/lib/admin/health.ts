import { constants } from "node:fs";
import { access } from "node:fs/promises";
import { sql } from "drizzle-orm";
import { db } from "@insertscout/db";
import { getQueueHealth, type QueueHealth } from "@insertscout/queue";

export type DependencyHealth = {
  name: string;
  ok: boolean;
  latencyMs: number | null;
  detail: string;
};

export type SystemHealth = {
  database: DependencyHealth;
  storage: DependencyHealth;
  queue: QueueHealth;
};

export async function getSystemHealth(): Promise<SystemHealth> {
  const [database, storage, queue] = await Promise.all([
    checkDatabase(),
    checkStorage(),
    getQueueHealth(),
  ]);

  return { database, storage, queue };
}

async function checkDatabase(): Promise<DependencyHealth> {
  const start = Date.now();

  try {
    await db.execute(sql`select 1`);
    return {
      name: "Postgres",
      ok: true,
      latencyMs: Date.now() - start,
      detail: "Connected",
    };
  } catch (error) {
    return {
      name: "Postgres",
      ok: false,
      latencyMs: null,
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

async function checkStorage(): Promise<DependencyHealth> {
  const location = process.env.STORAGE_LOC ?? "/var/lib/insertscout";

  try {
    await access(location, constants.W_OK);
    return {
      name: "Storage",
      ok: true,
      latencyMs: null,
      detail: location,
    };
  } catch (error) {
    return {
      name: "Storage",
      ok: false,
      latencyMs: null,
      detail: `${location}: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
