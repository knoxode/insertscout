import { afterAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";

process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;

const { db } = await import("../../packages/db/src/db");
const { referenceUploads } = await import("../../packages/db/src/schema");
const {
  findReferenceUploadByChecksumDB,
  insertReferenceUploadDB,
  recycleReferenceUploadDB,
} = await import("../../packages/db/src/operations/uploads/base");

const suffix = crypto.randomUUID();
const userId = `upload-slot-${suffix}`;
const checksum = `checksum-${suffix}`;

function newUpload(overrides: Partial<{ type: "GENOME_FASTA" | "TDNA_FASTA" }> = {}) {
  return insertReferenceUploadDB({
    userId,
    type: overrides.type ?? "GENOME_FASTA",
    originalName: "genome.fa",
    checksum,
    size: 1234,
  });
}

async function readRow(id: string) {
  const [row] = await db
    .select()
    .from(referenceUploads)
    .where(eq(referenceUploads.id, id))
    .limit(1);
  return row;
}

afterAll(async () => {
  await db.delete(referenceUploads).where(eq(referenceUploads.userId, userId));
});

describe("reference upload slots", () => {
  it("finds the row that owns a (user, type, checksum) slot", async () => {
    const inserted = await newUpload();

    const found = await findReferenceUploadByChecksumDB({
      userId,
      type: "GENOME_FASTA",
      checksum,
    });

    expect(found?.id).toBe(inserted?.id);
    expect(found?.status).toBe("UPLOADING");

    // The same bytes under another type get their own slot.
    const otherType = await findReferenceUploadByChecksumDB({
      userId,
      type: "TDNA_FASTA",
      checksum,
    });
    expect(otherType).toBeNull();
  });

  it("rejects a second row for the same slot with SQLSTATE 23505", async () => {
    const attempt = newUpload();

    await expect(attempt).rejects.toMatchObject({
      cause: { code: "23505" },
    });
  });

  it("recycles a deleted row so the checksum can be uploaded again", async () => {
    const [row] = await db
      .select()
      .from(referenceUploads)
      .where(eq(referenceUploads.userId, userId))
      .limit(1);

    await db
      .update(referenceUploads)
      .set({ status: "DELETED", deletedAt: new Date() })
      .where(eq(referenceUploads.id, row!.id));

    const recycled = await recycleReferenceUploadDB({
      id: row!.id,
      originalName: "genome-again.fa",
      size: 4321,
    });

    expect(recycled?.id).toBe(row!.id);

    const after = await readRow(row!.id);
    expect(after?.status).toBe("UPLOADING");
    expect(after?.deletedAt).toBeNull();
    expect(after?.deletionRequestedAt).toBeNull();
    expect(after?.originalFilename).toBe("genome-again.fa");
    expect(after?.fileSizeBytes).toBe(4321);
  });
});
