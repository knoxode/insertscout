import fs from "fs/promises";
import path from "path";
import os from "os";
import crypto from "crypto";

export default async function createWorkspace(jobRunId: string) {
  const base = path.join(os.tmpdir(), "biojobs");
  const dir = path.join(base, `${jobRunId}-${crypto.randomBytes(4).toString("hex")}`);
  return fs.mkdir(dir, { recursive: true }).then(() => dir);
}


