import fs from "fs";
import path from "path";
import crypto from "crypto";
import { pipeline } from "stream/promises";
import type { StorageBackend, StorageProvider } from "./types";
import { BaseStorageProvider } from "./base";

const DEFAULT_STORAGE_BASE =
  process.env.STORAGE_PATH || path.join(process.cwd(), "storage");

/** helper to get absolute path for a relative key */
function abs(base: string, relativeKey: string) {
  const segments = relativeKey.split("/").filter(Boolean);
  return path.join(base, ...segments);
}

function makeLocalBackend(basePath = DEFAULT_STORAGE_BASE): StorageBackend {
  return {
    async uploadStream(destinationPath, stream, opts) {
      const absolute = abs(basePath, destinationPath);
      await fs.promises.mkdir(path.dirname(absolute), { recursive: true });

      const tmp = `${absolute}.tmp-${crypto.randomBytes(8).toString("hex")}`;
      const ws = fs.createWriteStream(tmp, { mode: opts?.mode ?? 0o600 });

      await pipeline(stream, ws);
      await fs.promises.rename(tmp, absolute);
    },

    async uploadBuffer(destinationPath, buffer, opts) {
      const absolute = abs(basePath, destinationPath);
      await fs.promises.mkdir(path.dirname(absolute), { recursive: true });

      const tmp = `${absolute}.tmp-${crypto.randomBytes(8).toString("hex")}`;
      await fs.promises.writeFile(tmp, buffer, {
        mode: opts?.mode ?? 0o600,
      });

      await fs.promises.rename(tmp, absolute);
    },

    async rename(fromPath, toPath) {
      const a = abs(basePath, fromPath);
      const b = abs(basePath, toPath);

      await fs.promises.mkdir(path.dirname(b), { recursive: true });
      await fs.promises.rename(a, b);
    },

    async copy(fromPath, toPath) {
      const a = abs(basePath, fromPath);
      const b = abs(basePath, toPath);

      await fs.promises.mkdir(path.dirname(b), { recursive: true });
      await fs.promises.copyFile(a, b);
    },

    async delete(p) {
      const a = abs(basePath, p);
      await fs.promises.unlink(a).catch(() => { });
    },

    async exists(p) {
      try {
        await fs.promises.stat(abs(basePath, p));
        return true;
      } catch {
        return false;
      }
    },

    getAbsolutePath(p: string) {
      return abs(basePath, p);
    },
  };
}

export class LocalStorageProvider extends BaseStorageProvider {
  constructor(
    backend: StorageBackend,
    private publicBaseUrl: string,
    storageBase?: string
  ) {
    super(backend, storageBase);
  }

  async getPublicUrl(storedPath: string): Promise<string> {
    return `${this.publicBaseUrl}/api/storage/${storedPath}`;
  }
}

/** factory */
export function makeLocalStorageProvider(
  basePath?: string
): StorageProvider {
  const resolvedBase = basePath ?? DEFAULT_STORAGE_BASE;
  const backend = makeLocalBackend(resolvedBase);

  return new LocalStorageProvider(
    backend,
    process.env.PUBLIC_API_BASE ?? "",
    resolvedBase
  );
}
