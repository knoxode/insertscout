export type ValidatedUploadFile = {
  file: File;
  originalName: string;
  extension: string;
  size: number;
};

export type FileUploadValidationOptions = {
  maxFiles?: number;
  maxFileSizeBytes?: number;
  allowedExtensions?: string[];
};

const DEFAULT_OPTIONS: Required<FileUploadValidationOptions> = {
  maxFiles: 20,
  maxFileSizeBytes: 2 * 1024 * 1024 * 1024, // 2GB
  allowedExtensions: [
    ".fastq",
    ".fastq.gz",
    ".fq",
    ".fq.gz",
    ".bam",
    ".vcf",
  ],
};

function getExtension(filename: string): string {
  const lower = filename.toLowerCase();

  if (lower.endsWith(".fastq.gz")) return ".fastq.gz";
  if (lower.endsWith(".fq.gz")) return ".fq.gz";

  const parts = lower.split(".");
  if (parts.length < 2) return "";

  return "." + parts.pop();
}

export function validateFileUpload(
  files: File[],
  options?: FileUploadValidationOptions
): ValidatedUploadFile[] {
  const config = { ...DEFAULT_OPTIONS, ...options };

  if (!files || files.length === 0) {
    throw new Error("No files provided.");
  }

  if (files.length > config.maxFiles) {
    throw new Error(
      `Too many files. Maximum allowed is ${config.maxFiles}.`
    );
  }

  const seenNames = new Set<string>();
  const validated: ValidatedUploadFile[] = [];

  for (const file of files) {
    if (!file.name) {
      throw new Error("File without a valid name detected.");
    }

    if (file.size === 0) {
      throw new Error(`File "${file.name}" is empty.`);
    }

    if (file.size > config.maxFileSizeBytes) {
      throw new Error(
        `File "${file.name}" exceeds maximum size of ${config.maxFileSizeBytes / (1024 * 1024)
        } MB.`
      );
    }

    if (seenNames.has(file.name)) {
      throw new Error(
        `Duplicate filename detected in upload: "${file.name}".`
      );
    }

    seenNames.add(file.name);

    const extension = getExtension(file.name);

    if (!extension || !config.allowedExtensions.includes(extension)) {
      throw new Error(
        `File "${file.name}" has unsupported extension "${extension}".`
      );
    }

    validated.push({
      file,
      originalName: file.name,
      extension,
      size: file.size,
    });
  }

  return validated;
}
