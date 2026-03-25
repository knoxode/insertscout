import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pipeline } from "node:stream/promises";
/**
 * Resolve a POSIX-style storage key into an absolute filesystem path.
 * Enforces no path traversal.
 */
function resolvePath(basePath, key) {
    const normalized = key.replace(/^\/+/, ""); // strip leading slashes
    const resolved = path.resolve(basePath, ...normalized.split("/"));
    // Prevent escaping basePath
    if (!resolved.startsWith(path.resolve(basePath))) {
        throw new Error(`Invalid storage key (path traversal): ${key}`);
    }
    return resolved;
}
export function makeLocalBackend(basePath) {
    const base = path.resolve(basePath);
    return {
        async putStream(key, stream, opts) {
            const target = resolvePath(base, key);
            await fs.promises.mkdir(path.dirname(target), { recursive: true });
            const tmp = `${target}.tmp-${crypto.randomBytes(6).toString("hex")}`;
            const ws = fs.createWriteStream(tmp, {
                mode: opts?.mode ?? 0o600,
            });
            await pipeline(stream, ws);
            // Atomic replace
            await fs.promises.rename(tmp, target);
        },
        async putBuffer(key, buffer, opts) {
            const target = resolvePath(base, key);
            await fs.promises.mkdir(path.dirname(target), { recursive: true });
            const tmp = `${target}.tmp-${crypto.randomBytes(6).toString("hex")}`;
            await fs.promises.writeFile(tmp, buffer, {
                mode: opts?.mode ?? 0o600,
            });
            await fs.promises.rename(tmp, target);
        },
        async rename(fromPath, toPath) {
            const a = resolvePath(base, fromPath);
            const b = resolvePath(base, toPath);
            await fs.promises.mkdir(path.dirname(b), { recursive: true });
            await fs.promises.rename(a, b);
        },
        async move(from, to) {
            const src = resolvePath(base, from);
            const dest = resolvePath(base, to);
            await fs.promises.mkdir(path.dirname(dest), { recursive: true });
            await fs.promises.rename(src, dest);
        },
        async copy(from, to) {
            const src = resolvePath(base, from);
            const dest = resolvePath(base, to);
            await fs.promises.mkdir(path.dirname(dest), { recursive: true });
            await fs.promises.copyFile(src, dest);
        },
        async delete(key) {
            const target = resolvePath(base, key);
            try {
                await fs.promises.unlink(target);
            }
            catch (err) {
                if (err.code !== "ENOENT")
                    throw err;
            }
        },
        async exists(key) {
            try {
                await fs.promises.stat(resolvePath(base, key));
                return true;
            }
            catch {
                return false;
            }
        },
        getLocalPath(key) {
            console.log(`[Local Storage Backend]: returning "${resolvePath(base, key)}"`);
            return resolvePath(base, key);
        },
    };
}
