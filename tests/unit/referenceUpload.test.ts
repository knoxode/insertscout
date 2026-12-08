import { describe, expect, it } from "bun:test";
import { canRecycleReferenceUpload } from "../../packages/core/src/uploads/referenceUploadPolicy";
import { ReferenceUploadConflictError } from "../../packages/core/src/uploads/errors";

describe("canRecycleReferenceUpload", () => {
  it("takes over rows that no longer own a live reference", () => {
    for (const status of ["UPLOADING", "FAILED", "DELETED"]) {
      expect(canRecycleReferenceUpload(status)).toBe(true);
    }
  });

  it("treats a live or in-progress deletion as a conflict", () => {
    for (const status of ["READY", "DELETING"]) {
      expect(canRecycleReferenceUpload(status)).toBe(false);
    }
  });
});

describe("ReferenceUploadConflictError", () => {
  it("carries the code the upload route maps to a 409", () => {
    const error = new ReferenceUploadConflictError("genome.fa");

    expect(error.code).toBe("REFERENCE_ALREADY_UPLOADED");
    expect(error.message).toContain("genome.fa");
    expect(error.message).toContain("already been uploaded");
  });
});
