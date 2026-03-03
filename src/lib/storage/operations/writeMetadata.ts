import type { StorageBackend } from "@/lib/storage/types";

export async function writeMetadata(
  backend: StorageBackend,
  destFinal: string,
  meta: Record<string, any>
) {
  const metaPath = `${destFinal}.meta.json`;

  if (backend.uploadBuffer) {
    await backend.uploadBuffer(
      metaPath,
      Buffer.from(JSON.stringify(meta, null, 2))
    );
    return;
  }

  if (backend.uploadStream) {
    const { Readable } = await import("stream");
    await backend.uploadStream(
      metaPath,
      Readable.from(JSON.stringify(meta, null, 2))
    );
  }
}
