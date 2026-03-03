import crypto from "crypto";
import { Transform } from "stream";
import type { StorageBackend } from "@/lib/storage/types";

export async function uploadWithChecksum(
  backend: StorageBackend,
  file: File,
  destTemp: string
): Promise<{ checksum: string }> {
  const hash = crypto.createHash("sha256");

  const hashTransform = new Transform({
    transform(chunk, _enc, cb) {
      try {
        hash.update(chunk);
        cb(null, chunk);
      } catch (err) {
        cb(err as Error);
      }
    },
  });

  const maybeStream = (file as any).stream?.();

  if (maybeStream && typeof maybeStream.pipe === "function") {
    if (!backend.uploadStream)
      throw new Error("Backend does not support stream uploads");

    await backend.uploadStream(destTemp, maybeStream.pipe(hashTransform));
  } else {
    const buffer = Buffer.from(await file.arrayBuffer());
    hash.update(buffer);

    if (backend.uploadBuffer) {
      await backend.uploadBuffer(destTemp, buffer);
    } else if (backend.uploadStream) {
      const { Readable } = await import("stream");
      await backend.uploadStream(destTemp, Readable.from(buffer));
    } else {
      throw new Error("Backend lacks uploadStream and uploadBuffer");
    }
  }

  return { checksum: hash.digest("hex") };
}
