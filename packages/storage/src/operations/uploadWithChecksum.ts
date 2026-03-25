import crypto from "node:crypto";
import { Transform, Readable } from "node:stream";
import { createReadStream } from "node:fs";
import type { FileSource, StorageBackend } from "../types";

function sourceToReadable(source: FileSource): Readable {
  switch (source.kind) {
    case "path":
      return createReadStream(source.path);

    case "stream":
      return source.stream;

    case "file":
      // If your runtime supports it (Node 18+), this is the best option.
      return Readable.fromWeb(source.file.stream() as any);

    default:
      throw new Error("Unsupported FileSource variant");
  }
}

export async function uploadWithChecksum(
  backend: StorageBackend,
  source: FileSource,
  destTemp: string
): Promise<{ checksum: string }> {
  const hash = crypto.createHash("sha256");

  const hashTransform = new Transform({
    transform(chunk, _enc, cb) {
      hash.update(chunk);
      cb(null, chunk);
    },
  });

  const stream = sourceToReadable(source);
  await backend.putStream(destTemp, stream.pipe(hashTransform));

  return { checksum: hash.digest("hex") };
}
