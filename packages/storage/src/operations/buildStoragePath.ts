import crypto from "crypto";
import { resolveNamespace } from "./resolveNamespace";
import { sanitizeSegment } from "./sanitizeSegment";
import type { StoreFileInput } from "../types";
import { resolveOwnerSegment } from "./resolveOwnerSegment";

export function buildStoragePath(input: StoreFileInput, TMP_SUFFIX: string) {
  const namespace = resolveNamespace(input.uploadType);
  const entitySeg = sanitizeSegment(input.entityId || "unknown");
  const ownerSeg = resolveOwnerSegment(input);

  const relativeDir = [namespace, ownerSeg, entitySeg].join("/");

  const ext =
    input.originalFilename?.includes(".")
      ? input.originalFilename.slice(
        input.originalFilename.lastIndexOf(".")
      )
      : "";

  const safeExt = ext.replace(/[^a-zA-Z0-9.]/g, "");
  const sanitizedOriginal = sanitizeSegment(
    input.originalFilename || `${input.entityId}${safeExt}`
  );

  const storedFilename = sanitizedOriginal;

  const tempFilename = `${storedFilename}${TMP_SUFFIX}-${crypto
    .randomBytes(6)
    .toString("hex")}`;

  return {
    storedFilename,
    destFinal: `${relativeDir}/${storedFilename}`,
    destTemp: `${relativeDir}/${tempFilename}`,
  };
}
