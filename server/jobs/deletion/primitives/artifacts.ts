import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { artifacts } from "@/db";

import { safeDelete as safeFileDelete } from "./safeDelete";
import { safeDBDelete } from "./safeDBDelete";

export async function deleteArtifactById(artifactId: string) {
  // 1. Claim deletion (idempotency gate)
  const didDelete = await safeDBDelete(
    artifacts,
    artifacts.id,
    artifacts.deletedAt,
    artifactId
  );

  if (!didDelete) return;

  // 2. Fetch path AFTER claiming
  const art = await db
    .select({ path: artifacts.path })
    .from(artifacts)
    .where(eq(artifacts.id, artifactId))
    .limit(1)
    .then(rows => rows[0]);

  if (!art) return;

  // 3. Delete file
  const res = await safeFileDelete(art.path, 3, 500);

  if (!res.ok) {
    throw new Error(`Failed to delete ${art.path}`);
  }
}
