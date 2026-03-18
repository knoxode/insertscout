import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { sampleUploads } from "@/db";

import { safeDelete as safeFileDelete } from "./safeDelete";
import { safeDBDelete } from "./safeDBDelete";

export async function deleteSampleUploadById(sampleId: string) {
  // 1. Claim deletion (idempotency gate)
  const didDelete = await safeDBDelete(
    sampleUploads,
    sampleUploads.id,
    sampleUploads.deletedAt,
    sampleId
  );

  if (!didDelete) return;

  // 2. Fetch file path AFTER claiming
  const row = await db
    .select({ path: sampleUploads.storedPath })
    .from(sampleUploads)
    .where(eq(sampleUploads.id, sampleId))
    .limit(1)
    .then(r => r[0]);

  if (!row) return;

  // 3. Delete file
  const res = await safeFileDelete(row.path, 3, 500);

  if (!res.ok) {
    throw new Error(`Failed to delete sample upload ${row.path}`);
  }
}
