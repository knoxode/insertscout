import type { StorageBackend } from "../types";

export async function writeMetadata(
  backend: StorageBackend,
  destFinal: string,
  meta: Record<string, any>
) {
  const metaPath = `${destFinal}.meta.json`;

  if (backend.putBuffer) {
    await backend.putBuffer(
      metaPath,
      Buffer.from(JSON.stringify(meta, null, 2))
    );
    return;
  }

  if (backend.putStream) {
    const { Readable } = await import("stream");
    await backend.putStream(
      metaPath,
      Readable.from(JSON.stringify(meta, null, 2))
    );
  }
}
