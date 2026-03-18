import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

async function acquireProjectLock(projectId: string) {
  const q = sql`SELECT pg_try_advisory_lock(('x' || substring(md5(${projectId}) for 16))::bit(64)::bigint) as ok`;
  const r = await db.execute(q);
  return Boolean(r.rows?.[0]?.ok);
}

async function releaseProjectLock(projectId: string) {
  const q = sql`SELECT pg_advisory_unlock(('x' || substring(md5(${projectId}) for 16))::bit(64)::bigint) as ok`;
  await db.execute(q);
  // ignore result
}

export async function withProjectLock<T>(
  projectId: string,
  fn: () => Promise<T>
): Promise<T> {
  const acquired = await acquireProjectLock(projectId);

  if (!acquired) {
    throw new Error(`Could not acquire lock for project ${projectId}`);
  }

  try {
    return await fn();
  } finally {
    await releaseProjectLock(projectId);
  }
}
