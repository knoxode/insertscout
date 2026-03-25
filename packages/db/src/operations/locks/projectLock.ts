import { sql } from "drizzle-orm";
import { db } from "../../db";

export async function acquireProjectLock(projectId: string): Promise<boolean> {
  const q = sql`
    SELECT pg_try_advisory_lock(
      ('x' || substring(md5(${projectId}) for 16))::bit(64)::bigint
    ) as ok
  `;
  const r = await db.execute(q);
  return Boolean(r.rows?.[0]?.ok);
}

export async function releaseProjectLock(projectId: string): Promise<void> {
  const q = sql`
    SELECT pg_advisory_unlock(
      ('x' || substring(md5(${projectId}) for 16))::bit(64)::bigint
    )
  `;
  await db.execute(q);
}
