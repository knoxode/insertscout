import getHumanReadableFileSize from "../helpers/fileSize";
import { createHash } from "crypto";
import { gunzipSync } from "node:zlib";
import type { FileUploadValidationOptions, ValidatedUploadFile } from "./types";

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
  const prefix = new Uint8Array(await file.slice(0, 16 * 1024).arrayBuffer());

  if (isGzip) {
    if (prefix[0] !== 0x1f || prefix[1] !== 0x8b) {
      throw new FileUploadValidationError(
        `File "${name}" is not a valid gzip FASTA.`,
      );
    }

    if (singleFasta) {
      const text = gunzipSync(Buffer.from(await file.arrayBuffer())).toString(
        "utf8",
      );
      const headerCount = countFastaHeaders(text);
      if (headerCount !== 1) {
        throw new FileUploadValidationError(
          `T-DNA FASTA must contain exactly one sequence (found ${headerCount}).`,
        );
      }
    }

    return;
  }

  if (prefix.includes(0)) {
    throw new FileUploadValidationError(
      `File "${name}" looks binary, not FASTA.`,
    );
  }

  const text = new TextDecoder().decode(prefix);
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
