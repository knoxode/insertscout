import fs from "fs";
import path from "path";

const defaultReferencePath = path.resolve(
  "tests/alignment/test-data/reference_genomes/TAIR10-1.fasta"
);

export function getReferencePath() {
  const referencePath =
    process.env.TEST_TAIR10_REFERENCE || defaultReferencePath;

  if (!fs.existsSync(referencePath)) {
    throw new Error(
      `
TAIR10 reference not found.

Expected at:
  ${referencePath}

Either:
  1) Place TAIR10-1.fasta in tests/alignment/test-data/reference_genomes/
  OR
  2) Set TEST_TAIR10_REFERENCE to the absolute path

Example:
  export TEST_TAIR10_REFERENCE=/path/to/TAIR10-1.fasta
`
    );
  }

  return referencePath;
}
