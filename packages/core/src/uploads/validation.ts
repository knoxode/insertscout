import getHumanReadableFileSize from "../helpers/fileSize";
import { createHash } from "crypto";
import { gunzipSync } from "node:zlib";
import type { FileUploadValidationOptions, ValidatedUploadFile } from "./types";

const BINARY_PREFIX_BYTES = 16 * 1024;
const SNAPGENE_MAGIC = [0x09, 0x00, 0x00, 0x00];

/**
 * Returns a short reason when the bytes look like a binary sequence-editor
 * file (SnapGene, Benchling export, etc.) rather than plain-text FASTA.
 */
function detectBinaryContent(bytes: Uint8Array): string | null {
  if (bytes.length === 0) return null;

  if (SNAPGENE_MAGIC.every((b, i) => bytes[i] === b)) {
    return "a SnapGene/.dna binary file";
  }

  const head = new TextDecoder("latin1").decode(
    bytes.subarray(0, Math.min(bytes.length, 512)),
  );

  let nonText = 0;
  for (const byte of bytes) {
    if (byte === 0x00) {
      return "a binary file (it contains null bytes)";
    }
    // Allow tab, newline and carriage return.
    if (byte === 0x09 || byte === 0x0a || byte === 0x0d) continue;
    if (byte < 0x20 || byte === 0x7f) {
      return "a binary file (it contains non-text control characters)";
    }
    if (byte > 0x7e) nonText++;
  }

  if (head.includes("SnapGene")) {
    return "a SnapGene/.dna binary file";
  }

  if (nonText / bytes.length > 0.05) {
    return "a binary file, not plain-text FASTA";
  }

  return null;
}

function describeBinary(reason: string): string {
  return reason.includes("SnapGene")
    ? `is ${reason}, not FASTA. Open it in SnapGene (or your sequence editor) and export/copy it as FASTA before uploading.`
    : `looks like ${reason}, not FASTA. Upload a plain-text FASTA exported from your sequence editor.`;
}

function hasSequenceData(text: string): boolean {
  let sawHeader = false;

  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith(">")) {
      sawHeader = true;
      continue;
    }
    if (sawHeader && line.trim().length > 0) {
      return true;
    }
  }

  return false;
}

async function readDecompressedPrefix(file: File): Promise<Uint8Array> {
  const reader = file
    .stream()
    .pipeThrough(new DecompressionStream("gzip"))
    .getReader();

  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (total < BINARY_PREFIX_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      chunks.push(value);
      total += value.byteLength;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return merged.subarray(0, BINARY_PREFIX_BYTES);
}

export class FileUploadValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FileUploadValidationError";
  }
}


/* ========== defaults / presets ========== */

export const DEFAULT_OPTIONS: Required<FileUploadValidationOptions> = {
  maxFiles: 20,
  maxFileSizeBytes: 2 * 1024 * 1024 * 1024, // 2 gigabytes
  allowedExtensions: [".fastq", ".fastq.gz", ".fq", ".fq.gz"],
  fasta: false,
  singleFasta: false,
};

export const SAMPLE_UPLOAD_OPTIONS: Required<FileUploadValidationOptions> = {
  ...DEFAULT_OPTIONS,
};

export const GENOME_UPLOAD_OPTIONS: Required<FileUploadValidationOptions> = {
  maxFiles: 1,
  maxFileSizeBytes: 1 * 1024 * 1024 * 1024, // 1 gigabyte
  allowedExtensions: [".fa", ".fasta", ".fa.gz", ".fasta.gz", ".fna", ".fna.gz"],
  fasta: true,
  singleFasta: false,
};

export const TDNA_UPLOAD_OPTIONS: Required<FileUploadValidationOptions> = {
  maxFiles: 1,
  maxFileSizeBytes: 100 * 1024 * 1024, // 100 megabytes
  allowedExtensions: [".fa", ".fasta", ".fa.gz", ".fasta.gz", ".fna", ".fna.gz"],
  fasta: true,
  singleFasta: true,
};

export const ANNOTATION_UPLOAD_OPTIONS: Required<FileUploadValidationOptions> = {
  maxFiles: 5,
  maxFileSizeBytes: 1 * 1024 * 1024 * 1024, // 1 gigabyte
  allowedExtensions: [".gff", ".gtf", ".gff3"],
  fasta: false,
  singleFasta: false,
};

/* ========== helpers ========== */
function detectExtension(filename: string): string {
  const lower = filename.toLowerCase().trim();

  // Common multi-dot suffixes we want to preserve
  const doubles = [
    ".fastq.gz",
    ".fq.gz",
    ".fa.gz",
    ".fasta.gz",
    ".fna.gz",
    ".tar.gz",
    ".bed.gz",
  ];
  for (const d of doubles) {
    if (lower.endsWith(d)) return d;
  }

  const parts = lower.split(".");
  if (parts.length < 2) return "";
  return "." + parts.pop();
}

async function validateFastaContent(
  file: File,
  singleFasta: boolean,
): Promise<void> {
  const name = file.name;
  const isGzip = name.toLowerCase().endsWith(".gz");
  const rawPrefix = new Uint8Array(
    await file.slice(0, BINARY_PREFIX_BYTES).arrayBuffer(),
  );

  if (isGzip) {
    if (rawPrefix[0] !== 0x1f || rawPrefix[1] !== 0x8b) {
      throw new FileUploadValidationError(
        `File "${name}" is not a valid gzip FASTA.`,
      );
    }

    // For T-DNA (single record) we need the whole file to count headers.
    // It is capped at 100 MB, so decompressing it is safe.
    if (singleFasta) {
      const decompressed = gunzipSync(Buffer.from(await file.arrayBuffer()));
      const bytes = new Uint8Array(decompressed);
      const binaryReason = detectBinaryContent(
        bytes.subarray(0, BINARY_PREFIX_BYTES),
      );
      if (binaryReason) {
        throw new FileUploadValidationError(
          `File "${name}" ${describeBinary(binaryReason)}`,
        );
      }

      const text = decompressed.toString("utf8");
      const headerCount = countFastaHeaders(text);
      if (headerCount !== 1) {
        throw new FileUploadValidationError(
          `T-DNA FASTA must contain exactly one sequence (found ${headerCount}).`,
        );
      }
      if (!hasSequenceData(text)) {
        throw new FileUploadValidationError(
          `T-DNA FASTA "${name}" has a header but no sequence data.`,
        );
      }
      return;
    }

    // Large genomes: inspect only the decompressed prefix.
    const prefix = await readDecompressedPrefix(file);
    const binaryReason = detectBinaryContent(prefix);
    if (binaryReason) {
      throw new FileUploadValidationError(
        `File "${name}" ${describeBinary(binaryReason)}`,
      );
    }

    const text = new TextDecoder().decode(prefix);
    if (text.trimStart()[0] !== ">") {
      throw new FileUploadValidationError(
        `File "${name}" is not a FASTA file (missing '>').`,
      );
    }
    return;
  }

  const binaryReason = detectBinaryContent(rawPrefix);
  if (binaryReason) {
    throw new FileUploadValidationError(
      `File "${name}" ${describeBinary(binaryReason)}`,
    );
  }

  const text = new TextDecoder().decode(rawPrefix);
  if (text.trimStart()[0] !== ">") {
    throw new FileUploadValidationError(
      `File "${name}" is not a FASTA file (missing '>').`,
    );
  }

  if (singleFasta) {
    const fullText = await file.text();
    const headerCount = countFastaHeaders(fullText);
    if (headerCount !== 1) {
      throw new FileUploadValidationError(
        `T-DNA FASTA must contain exactly one sequence (found ${headerCount}).`,
      );
    }
    if (!hasSequenceData(fullText)) {
      throw new FileUploadValidationError(
        `T-DNA FASTA "${name}" has a header but no sequence data.`,
      );
    }
  }
}

function countFastaHeaders(text: string): number {
  return text
    .split(/\r?\n/)
    .filter((line) => line.startsWith(">")).length;
}

async function computeSHA256(file: File): Promise<string> {
  const hash = createHash("sha256");
  const reader = file.stream().getReader();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) hash.update(value);
  }
  return hash.digest("hex");
}

/* ========== core validator (pure) ========== */

export async function validateFileUploadBase(
  files: File[],
  opts: FileUploadValidationOptions
): Promise<ValidatedUploadFile[]> {
  const config: Required<FileUploadValidationOptions> = {
    ...DEFAULT_OPTIONS,
    ...(opts ?? {}),
    // Normalize allowedExtensions to lower-case with dot
    allowedExtensions: (opts?.allowedExtensions ?? DEFAULT_OPTIONS.allowedExtensions).map((e) =>
      e.startsWith(".") ? e.toLowerCase() : "." + e.toLowerCase()
    ),
  };

  const allowed = new Set(config.allowedExtensions.map(e => e.toLowerCase()));

  if (!files || files.length === 0) {
    throw new FileUploadValidationError("No files provided.");
  }

  if (files.length > config.maxFiles) {
    throw new FileUploadValidationError(`Too many files. Maximum allowed is ${config.maxFiles}.`);
  }

  const seen = new Set<string>();
  const out: ValidatedUploadFile[] = [];

  for (const f of files) {
    if (!f.name) throw new FileUploadValidationError("File without a valid name detected.");
    if (typeof f.size !== "number") throw new FileUploadValidationError(`File "${f.name}" missing size info.`);
    if (f.size === 0) throw new FileUploadValidationError(`File "${f.name}" is empty.`);

    if (f.size > config.maxFileSizeBytes) {
      throw new FileUploadValidationError(
        `File "${f.name}" exceeds maximum size of ${getHumanReadableFileSize(f.size, 2)} MB.`
      );
    }

    if (seen.has(f.name)) {
      throw new FileUploadValidationError(`Duplicate filename detected in upload: "${f.name}".`);
    }
    seen.add(f.name);

    const ext = detectExtension(f.name);
    if (!ext) {
      throw new FileUploadValidationError(`Filename has no extension: "${f.name}".`);
    }

    if (!allowed.has(ext)) {
      throw new FileUploadValidationError(`File "${f.name}" has unsupported extension "${ext}".`);
    }

    if (config.fasta) {
      await validateFastaContent(f, config.singleFasta);
    }

    let checksum: string;
    try {
      checksum = await computeSHA256(f);
    } catch {
      throw new FileUploadValidationError(
        `Failed to compute checksum for "${f.name}".`
      );
    }

    out.push({
      file: f,
      originalName: f.name,
      checksum,
      extension: ext,
      size: f.size,
    });
  }

  return out;
}

/* ========== small typed wrappers for each upload type ========== */

export async function validateSampleUploads(files: File[], options?: Partial<FileUploadValidationOptions>) {
  const merged = { ...SAMPLE_UPLOAD_OPTIONS, ...(options ?? {}) };
  return validateFileUploadBase(files, merged);
}

export async function validateGenomeUpload(files: File[], options?: Partial<FileUploadValidationOptions>) {
  const merged = { ...GENOME_UPLOAD_OPTIONS, ...(options ?? {}) };
  const validated = await validateFileUploadBase(files, merged);
  if (validated.length !== 1) {
    throw new FileUploadValidationError("Genome uploads must contain exactly one FASTA file (or a single archive).");
  }
  return validated;
}

export async function validateTdnaUpload(files: File[], options?: Partial<FileUploadValidationOptions>) {
  const merged = { ...TDNA_UPLOAD_OPTIONS, ...(options ?? {}) };
  const validated = await validateFileUploadBase(files, merged);
  if (validated.length !== 1) {
    throw new FileUploadValidationError("T-DNA uploads must contain exactly one FASTA file.");
  }
  return validated;
}

export async function validateAnnotationUploads(files: File[], options?: Partial<FileUploadValidationOptions>) {
  const merged = { ...ANNOTATION_UPLOAD_OPTIONS, ...(options ?? {}) };
  return validateFileUploadBase(files, merged);
}
