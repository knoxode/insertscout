import { afterAll, beforeEach, describe, expect, it, mock } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const findOwnedAssemblyForDeletion = mock(async () => null as unknown);
const findOwnedAnnotationForDeletion = mock(async () => null as unknown);
const getAssemblyUsage = mock(async () => ({ projectCount: 0, jobCount: 0 }));
const getAnnotationUsage = mock(async () => ({ projectCount: 0, jobCount: 0 }));
const softDeleteAssembly = mock(async () => {});
const softDeleteAnnotation = mock(async () => {});
const hardDeleteAssembly = mock(async () => null as unknown);
const hardDeleteAnnotation = mock(async () => null as unknown);

mock.module("../../packages/core/src/reference/deletionOperations", () => ({
  findOwnedAssemblyForDeletion,
  findOwnedAnnotationForDeletion,
  getAssemblyUsage,
  getAnnotationUsage,
  softDeleteAssembly,
  softDeleteAnnotation,
  hardDeleteAssembly,
  hardDeleteAnnotation,
}));

const storageRoot = mkdtempSync(path.join(tmpdir(), "insertscout-ref-delete-"));
process.env.STORAGE_LOC = storageRoot;
process.env.STORAGE_BACKEND = "local";

const { deleteReference } = await import(
  "../../packages/core/src/reference/deleteReference"
);

function writeStoredFile(key: string) {
  const target = path.join(storageRoot, key);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, ">seq\nACGT\n");
  return target;
}

beforeEach(() => {
  findOwnedAssemblyForDeletion.mockClear();
  findOwnedAnnotationForDeletion.mockClear();
  getAssemblyUsage.mockClear();
  getAnnotationUsage.mockClear();
  softDeleteAssembly.mockClear();
  softDeleteAnnotation.mockClear();
  hardDeleteAssembly.mockClear();
  hardDeleteAnnotation.mockClear();

  findOwnedAssemblyForDeletion.mockResolvedValue(null);
  findOwnedAnnotationForDeletion.mockResolvedValue(null);
  getAssemblyUsage.mockResolvedValue({ projectCount: 0, jobCount: 0 });
  getAnnotationUsage.mockResolvedValue({ projectCount: 0, jobCount: 0 });
  hardDeleteAssembly.mockResolvedValue(null);
  hardDeleteAnnotation.mockResolvedValue(null);
});

afterAll(() => {
  mock.restore();
  rmSync(storageRoot, { recursive: true, force: true });
});

describe("deleteReference", () => {
  it("returns not_found for a reference the user does not own", async () => {
    const result = await deleteReference({
      kind: "assembly",
      id: "missing",
      userId: "user-1",
    });

    expect(result).toEqual({ status: "not_found" });
    expect(softDeleteAssembly).not.toHaveBeenCalled();
    expect(hardDeleteAssembly).not.toHaveBeenCalled();
  });

  it("refuses to delete a locked assembly", async () => {
    findOwnedAssemblyForDeletion.mockResolvedValueOnce({
      id: "assembly-1",
      isLocked: true,
    });

    const result = await deleteReference({
      kind: "assembly",
      id: "assembly-1",
      userId: "user-1",
    });

    expect(result).toEqual({ status: "locked" });
    expect(hardDeleteAssembly).not.toHaveBeenCalled();
  });

  it("soft deletes and keeps files when project history still uses it", async () => {
    findOwnedAssemblyForDeletion.mockResolvedValueOnce({
      id: "assembly-1",
      isLocked: false,
    });
    getAssemblyUsage.mockResolvedValueOnce({ projectCount: 2, jobCount: 1 });

    const result = await deleteReference({
      kind: "assembly",
      id: "assembly-1",
      userId: "user-1",
    });

    expect(result).toEqual({ status: "deleted", mode: "soft", filesRemoved: 0 });
    expect(softDeleteAssembly).toHaveBeenCalledWith("assembly-1");
    expect(hardDeleteAssembly).not.toHaveBeenCalled();
  });

  it("hard deletes an unused assembly and removes unique files", async () => {
    const fasta = writeStoredFile("refs/a.fa");
    const index = writeStoredFile("refs/a.fa.fai");

    findOwnedAssemblyForDeletion.mockResolvedValueOnce({
      id: "assembly-1",
      isLocked: false,
    });
    hardDeleteAssembly.mockResolvedValueOnce({
      paths: ["refs/a.fa", "refs/a.fa", "refs/a.fa.fai"],
      uploadIds: ["upload-1"],
    });

    const result = await deleteReference({
      kind: "assembly",
      id: "assembly-1",
      userId: "user-1",
    });

    expect(result).toEqual({ status: "deleted", mode: "hard", filesRemoved: 2 });
    expect(hardDeleteAssembly).toHaveBeenCalledWith("assembly-1");
    expect(existsSync(fasta)).toBe(false);
    expect(existsSync(index)).toBe(false);
  });

  it("tolerates a stored file that is already gone", async () => {
    findOwnedAssemblyForDeletion.mockResolvedValueOnce({
      id: "assembly-1",
      isLocked: false,
    });
    hardDeleteAssembly.mockResolvedValueOnce({
      paths: ["refs/missing.fa"],
      uploadIds: ["upload-1"],
    });

    const result = await deleteReference({
      kind: "assembly",
      id: "assembly-1",
      userId: "user-1",
    });

    // The local backend removes idempotently, so a missing file is still
    // counted as removed rather than failing the request.
    expect(result).toEqual({ status: "deleted", mode: "hard", filesRemoved: 1 });
  });

  it("soft deletes annotations used by a job", async () => {
    findOwnedAnnotationForDeletion.mockResolvedValueOnce({ id: "annotation-1" });
    getAnnotationUsage.mockResolvedValueOnce({ projectCount: 0, jobCount: 1 });

    const result = await deleteReference({
      kind: "annotation",
      id: "annotation-1",
      userId: "user-1",
    });

    expect(result).toEqual({ status: "deleted", mode: "soft", filesRemoved: 0 });
    expect(softDeleteAnnotation).toHaveBeenCalledWith("annotation-1");
    expect(hardDeleteAnnotation).not.toHaveBeenCalled();
  });
});
