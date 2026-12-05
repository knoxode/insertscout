import { describe, expect, it } from "bun:test";
import { createHash } from "node:crypto";

import {
  FileUploadValidationError,
  validateGenomeUpload,
  validateSampleUploads,
} from "../../packages/core/src/uploads/validation";

function file(name: string, contents = "ACGT", type = "text/plain") {
  return new File([contents], name, { type });
}

describe("validateSampleUploads", () => {
  it("accepts a valid FASTQ upload and computes a checksum", async () => {
    const [validated] = await validateSampleUploads([file("reads.fastq")]);
    expect(validated?.originalName).toBe("reads.fastq");
    expect(validated?.extension).toBe(".fastq");
    expect(validated?.checksum).toBe(
      createHash("sha256").update("ACGT").digest("hex"),
    );
  });

  it("accepts multi-dot extensions", async () => {
    const [validated] = await validateSampleUploads([file("reads.fastq.gz")]);
    expect(validated?.extension).toBe(".fastq.gz");
  });

  it("rejects empty files", async () => {
    await expect(
      validateSampleUploads([file("empty.fastq", "")]),
    ).rejects.toThrow(/empty/);
  });

  it("rejects unsupported extensions", async () => {
    await expect(validateSampleUploads([file("notes.txt")])).rejects.toThrow(
      /unsupported extension/,
    );
  });

  it("rejects duplicate filenames", async () => {
    await expect(
      validateSampleUploads([file("reads.fastq"), file("reads.fastq")]),
    ).rejects.toThrow(/Duplicate filename/);
  });

  it("rejects too many files", async () => {
    const files = Array.from({ length: 21 }, (_, i) =>
      file(`reads-${i}.fastq`),
    );
    await expect(validateSampleUploads(files)).rejects.toThrow(/Too many files/);
  });

  it("exposes a typed validation error", async () => {
    try {
      await validateSampleUploads([]);
      throw new Error("expected validation to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(FileUploadValidationError);
    }
  });
});

describe("validateGenomeUpload", () => {
  it("requires exactly one genome file", async () => {
    await expect(
      validateGenomeUpload([file("a.fa"), file("b.fa")], { maxFiles: 2 }),
    ).rejects.toThrow(/exactly one/);
  });
});
