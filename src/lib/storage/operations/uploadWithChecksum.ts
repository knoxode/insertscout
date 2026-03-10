import crypto from "crypto";
import { Transform, Readable } from "stream";
import { createReadStream } from "fs";
import type { FileSource, StorageBackend } from "@/lib/storage/types";

export async function uploadWithChecksum(
  backend: StorageBackend,
  source: FileSource,
  destTemp: string
): Promise<{ checksum: string }> {
  if (!backend.uploadStream) {
    throw new Error("Backend does not support stream uploads");
  }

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

  let stream: Readable;

  switch (source.kind) {
    case "path":
      stream = createReadStream(source.path);
      break;

    case "stream":
      stream = source.stream;
      break;

    case "file": {
      const maybeStream = (source.file as any).stream?.();

      if (maybeStream && typeof maybeStream.pipe === "function") {
        stream = maybeStream;
      } else {
        const buffer = Buffer.from(await source.file.arrayBuffer());
        stream = Readable.from(buffer);
      }
      break;
    }

    default:
      throw new Error("Unsupported FileSource variant");
  }

  await backend.uploadStream(destTemp, stream.pipe(hashTransform));

  return { checksum: hash.digest("hex") };
}
