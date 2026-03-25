import fs from "node:fs/promises";
import crypto from "node:crypto";
import { createReadStream } from "node:fs";
import { PassThrough, Readable } from "node:stream";
/* =========================
   Helpers
   ========================= */
function randomSuffix() {
    return crypto.randomBytes(6).toString("hex");
}
function sanitizeFilename(name) {
    return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}
function buildKey(prefix, filename) {
    const safe = sanitizeFilename(filename);
    return `${prefix}/${Date.now()}-${randomSuffix()}-${safe}`;
}
async function uploadWithChecksum(backend, key, source) {
    const hash = crypto.createHash("sha256");
    // --- PATH SOURCE ---
    if (source.kind === "path") {
        const stream = createReadStream(source.path);
        const tee = new PassThrough();
        tee.on("data", (chunk) => hash.update(chunk));
        const uploadPromise = backend.putStream(key, tee);
        stream.pipe(tee);
        await uploadPromise;
        return hash.digest("hex");
    }
    // --- STREAM SOURCE ---
    if (source.kind === "stream") {
        const tee = new PassThrough();
        tee.on("data", (chunk) => hash.update(chunk));
        const uploadPromise = backend.putStream(key, tee);
        source.stream.pipe(tee);
        await uploadPromise;
        return hash.digest("hex");
    }
    // --- BUFFER SOURCE ---
    if (source.kind === "buffer") {
        hash.update(source.buffer);
        if (backend.putBuffer) {
            await backend.putBuffer(key, source.buffer);
        }
        else {
            await backend.putStream(key, Readable.from(source.buffer));
        }
        return hash.digest("hex");
    }
    throw new Error("Unsupported source type");
}
async function finalize(backend, tempKey, finalKey) {
    if (backend.move) {
        await backend.move(tempKey, finalKey);
        return;
    }
    if (backend.copy) {
        await backend.copy(tempKey, finalKey);
        await backend.delete?.(tempKey);
        return;
    }
    throw new Error("Backend must support move or copy");
}
/* =========================
   Provider
   ========================= */
export function makeStorageProvider(backend, opts) {
    return {
        async storeFile(input) {
            const finalKey = buildKey(input.keyPrefix, input.filename);
            const tempKey = `${finalKey}.tmp-${randomSuffix()}`;
            try {
                const checksum = await uploadWithChecksum(backend, tempKey, input.source);
                await finalize(backend, tempKey, finalKey);
                return { key: finalKey, checksum };
            }
            catch (err) {
                // cleanup temp if possible
                await backend.delete?.(tempKey).catch(() => { });
                throw err;
            }
        },
        async readText(key) {
            if (!backend.getLocalPath) {
                throw new Error("readText not supported by this backend");
            }
            const p = backend.getLocalPath(key);
            return fs.readFile(p, "utf8");
        },
        async delete(key) {
            if (!backend.delete) {
                throw new Error("Backend does not support delete");
            }
            await backend.delete(key);
        },
        async getPublicUrl(key, options) {
            if (backend.getPublicUrl) {
                return backend.getPublicUrl(key, options);
            }
            if (opts?.fallbackPublicUrl) {
                return opts.fallbackPublicUrl(key);
            }
            throw new Error("No public URL strategy available");
        },
    };
}
