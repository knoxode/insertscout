import { describe, expect, it } from "bun:test";
import path from "node:path";

import { makeLocalBackend } from "../../packages/storage/src/backend/localBackend";
import { buildStoragePath } from "../../packages/storage/src/operations/buildStoragePath";
import { resolveNamespace } from "../../packages/storage/src/operations/resolveNamespace";
import { resolveOwnerSegment } from "../../packages/storage/src/operations/resolveOwnerSegment";
import { sanitizeSegment } from "../../packages/storage/src/operations/sanitizeSegment";

const base = "/tmp/insertscout-unit-storage";
const backend = makeLocalBackend(base);

describe("storage path safety", () => {
  it("resolves keys inside the base directory", () => {
    expect(backend.getLocalPath("samples/project/file.fastq")).toBe(
      path.join(base, "samples/project/file.fastq"),
    );
  });

  it("rejects parent-directory traversal", () => {
    expect(() => backend.getLocalPath("../outside")).toThrow(/path traversal/);
    expect(() => backend.getLocalPath("../../etc/passwd")).toThrow(
      /path traversal/,
    );
    expect(() => backend.getLocalPath("samples/../../etc/passwd")).toThrow(
      /path traversal/,
    );
  });

  it("rejects sibling-prefix traversal", () => {
    expect(() =>
      backend.getLocalPath("../insertscout-unit-storage-evil/file"),
    ).toThrow(/path traversal/);
  });
});

describe("sanitizeSegment", () => {
  it("removes path separators and unsafe characters", () => {
    expect(sanitizeSegment("../../etc/passwd")).toBe("..-..-etc-passwd");
    expect(sanitizeSegment("a/b\\c d")).toBe("a-b-c-d");
  });

  it("truncates long segments", () => {
    expect(sanitizeSegment("a".repeat(300))).toHaveLength(200);
  });
});

describe("buildStoragePath", () => {
  it("builds a namespaced path", () => {
    const result = buildStoragePath(
      {
        uploadType: "sample",
        projectId: "proj-1",
        entityId: "sample-1",
        originalFilename: "reads.fastq.gz",
        source: { kind: "path", path: "/tmp/reads.fastq.gz", sizeBytes: 1 },
      },
      ".tmp",
    );

    expect(result.destFinal).toBe("samples/proj-1/sample-1/reads.fastq.gz");
    expect(
      result.destTemp.startsWith("samples/proj-1/sample-1/reads.fastq.gz.tmp-"),
    ).toBe(true);
  });

  it("requires a project id for sample uploads", () => {
    expect(() =>
      resolveOwnerSegment({
        uploadType: "sample",
        entityId: "sample-1",
        originalFilename: "reads.fastq",
        source: { kind: "path", path: "/tmp/reads.fastq", sizeBytes: 1 },
      }),
    ).toThrow(/projectId/);
  });
});

describe("resolveNamespace", () => {
  it("maps upload types to storage namespaces", () => {
    expect(resolveNamespace("sample")).toBe("samples");
    expect(resolveNamespace("genome")).toBe("reference_assemblies");
    expect(resolveNamespace("annotation")).toBe("reference_annotations");
    expect(resolveNamespace("tdna")).toBe("tdna_constructs");
    expect(resolveNamespace("job_artifact")).toBe("artifacts");
    expect(resolveNamespace("combined_reference")).toBe("combined_references");
  });
});
