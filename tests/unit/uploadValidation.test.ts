import { describe, expect, it } from "bun:test";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";

import {
  FileUploadValidationError,
  validateGenomeUpload,
  validateSampleUploads,
  validateTdnaUpload,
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
      validateGenomeUpload(
        [file("a.fa", ">a\nACGT\n"), file("b.fa", ">b\nACGT\n")],
        { maxFiles: 2 },
      ),
    ).rejects.toThrow(/exactly one/);
  });

  it("accepts a multi-record genome FASTA", async () => {
    const [validated] = await validateGenomeUpload([
      file("genome.fasta", ">chr1\nACGT\n>chr2\nACGT\n"),
    ]);
    expect(validated?.extension).toBe(".fasta");
  });

  it("rejects binary genome content", async () => {
    const bytes = new Uint8Array([0x09, 0, 0, 0, 0x53]);
    await expect(
      validateGenomeUpload([new File([bytes], "genome.fasta")]),
    ).rejects.toThrow(/binary/);
  });

  it("rejects a gzipped SnapGene file renamed to .fasta.gz", async () => {
    const bytes = new Uint8Array(512);
    bytes.set([0x09, 0x00, 0x00, 0x00]);
    bytes.set(new TextEncoder().encode("SnapGene"), 8);
    const gz = gzipSync(Buffer.from(bytes));

    await expect(
      validateGenomeUpload([new File([gz], "genome.fasta.gz")]),
    ).rejects.toThrow(/SnapGene/);
  });

  it("accepts a gzipped multi-record genome FASTA", async () => {
    const gz = gzipSync(Buffer.from(">chr1\nACGT\n>chr2\nACGT\n"));
    const [validated] = await validateGenomeUpload([
      new File([gz], "genome.fasta.gz"),
    ]);
    expect(validated?.extension).toBe(".fasta.gz");
  });
});

describe("validateTdnaUpload", () => {
  it("accepts a single-record FASTA", async () => {
    const [validated] = await validateTdnaUpload([
      file("plasmid.fasta", ">plasmid\nACGTACGT\n"),
    ]);
    expect(validated?.extension).toBe(".fasta");
  });

  it("rejects multiple FASTA records", async () => {
    await expect(
      validateTdnaUpload([
        file("plasmid.fasta", ">one\nACGT\n>two\nACGT\n"),
      ]),
    ).rejects.toThrow(/exactly one sequence/);
  });

  it("rejects binary content with a .fasta extension", async () => {
    const bytes = new Uint8Array([0x09, 0, 0, 0, 0x53, 0x6e, 0x61, 0x70]);
    await expect(
      validateTdnaUpload([new File([bytes], "plasmid.fasta")]),
    ).rejects.toThrow(/binary/);
  });

  it("rejects a SnapGene .dna file renamed to .fasta", async () => {
    const bytes = new Uint8Array(256);
    bytes.set([0x09, 0x00, 0x00, 0x00]);
    bytes.set(
      new TextEncoder().encode("SnapGene"),
      8,
    );

    await expect(
      validateTdnaUpload([new File([bytes], "GB392_omega1NptIILgHb.fasta")]),
    ).rejects.toThrow(/SnapGene/);
  });

  it("rejects a gzipped SnapGene file renamed to .fasta.gz", async () => {
    const bytes = new Uint8Array(256);
    bytes.set([0x09, 0x00, 0x00, 0x00]);
    bytes.set(new TextEncoder().encode("SnapGene"), 8);
    const gz = gzipSync(Buffer.from(bytes));

    await expect(
      validateTdnaUpload([new File([gz], "plasmid.fasta.gz")]),
    ).rejects.toThrow(/SnapGene/);
  });

  it("rejects a FASTA header with no sequence data", async () => {
    await expect(
      validateTdnaUpload([file("plasmid.fasta", ">only-a-header\n")]),
    ).rejects.toThrow(/no sequence data/);
  });

  it("rejects text that is not FASTA", async () => {
    await expect(
      validateTdnaUpload([file("plasmid.fasta", "ACGTACGT\n")]),
    ).rejects.toThrow(/missing '>'/);
  });

  it("accepts a gzipped single-record FASTA", async () => {
    const gz = gzipSync(Buffer.from(">plasmid\nACGTACGT\n"));
    const [validated] = await validateTdnaUpload([
      new File([gz], "plasmid.fasta.gz"),
    ]);
    expect(validated?.extension).toBe(".fasta.gz");
  });

  it("rejects a gzipped multi-record FASTA", async () => {
    const gz = gzipSync(Buffer.from(">one\nACGT\n>two\nACGT\n"));
    await expect(
      validateTdnaUpload([new File([gz], "plasmid.fasta.gz")]),
    ).rejects.toThrow(/exactly one sequence/);
  });
});
