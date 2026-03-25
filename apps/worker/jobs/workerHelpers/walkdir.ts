import { readdir } from "fs/promises";
import fs from "fs/promises";
import path from "path";

export async function walkDir(root: string): Promise<string[]> {
  const rootAbs = path.resolve(root);
  const results: string[] = [];

  async function walk(current: string) {
    const entries = await readdir(current, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile()) {
        results.push(fullPath);
      };
    };
  };
  await walk(rootAbs);
  return results;
}


export async function fileFromPath(filePath: string): Promise<File> {
  const buffer = await fs.readFile(filePath);
  return new File([buffer], path.basename(filePath));
}
