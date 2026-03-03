import path from "path";

export const DEFAULT_STORAGE_BASE =
  process.env.STORAGE_PATH || path.join(process.cwd(), "storage");

export const TMP_SUFFIX = ".tmp";
