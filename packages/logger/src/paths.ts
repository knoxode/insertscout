import { existsSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";

/**
 * Resolves a relative log path against the monorepo root rather than the
 * process cwd. `next dev` runs from `apps/web` while the worker runs from
 * `apps/worker`, so a relative `LOG_FILE` must still point at one file.
 */
export function resolveLogFile(file: string): string {
  if (isAbsolute(file)) return file;

  return resolve(findRepoRoot(process.cwd()), file);
}

function findRepoRoot(start: string): string {
  let directory = start;

  for (;;) {
    if (
      existsSync(join(directory, "bun.lock")) &&
      existsSync(join(directory, "package.json"))
    ) {
      return directory;
    }

    const parent = dirname(directory);
    if (parent === directory) return start;
    directory = parent;
  }
}
