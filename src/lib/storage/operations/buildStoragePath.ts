import crypto from "crypto";
import { resolveNamespace } from "../paths";
import { sanitizeSegment } from "../utils";
import { TMP_SUFFIX } from "./../constants";
import type { StoreFileInput } from "@/lib/storage/types";
import { resolveOwnerSegment } from "./resolveOwnerSegment";

export function buildStoragePath(input: StoreFileInput) {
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
