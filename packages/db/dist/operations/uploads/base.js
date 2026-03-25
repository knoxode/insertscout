import { db } from "../../db";
import { referenceUploads } from "../../schema";
import { eq } from "drizzle-orm";
export async function insertReferenceUploadDB({ userId, type, originalName, checksum, size }) {
    const [id] = await db.insert(referenceUploads).values({
        userId,
        type, // DB enum value
        originalFilename: originalName,
        storedPath: "",
        checksum,
        fileSizeBytes: size,
        status: "UPLOADING",
        retentionExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    }).returning({ id: referenceUploads.id });
    return id;
}
export async function updateAfterReferenceUploadStoreDB({ id, storedPath }) {
    const [result] = await db.update(referenceUploads)
        .set({
        storedPath,
        status: "READY",
    })
        .where(eq(referenceUploads.id, id))
        .returning({
        id: referenceUploads.id,
        status: referenceUploads.status
    });
    return result;
}
