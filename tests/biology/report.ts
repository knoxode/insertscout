import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

import { runInsertionPipeline } from "../../apps/worker/jobs/bioAnalysisPipeline/postAlignAnalysis/runInsertionPipeline";

type Expected = number | [number, number];

type TruthTable = {
  provenance: {
    status: string;
    source: string;
    notes: string;
  };
  border_sequence: Record<string, Expected>;
};

const root = path.resolve(import.meta.dir, "../..");
const testData = path.join(root, "tests/test-data");
const fastqDir = path.join(testData, "input_fastq");
const reference =
  process.env.TEST_TAIR10_REFERENCE ??
  path.join(testData, "reference_genomes/TAIR10-1.fasta");
const workspaceRoot = path.join(testData, "tmp_workspace_biology");
const threads = Number(process.env.BIOLOGY_THREADS ?? 4);
const strict = process.argv.includes("--strict");
const sampleFilter = process.argv
  .find((arg) => arg.startsWith("--sample="))
  ?.slice("--sample=".length);

const truth = JSON.parse(
  readFileSync(path.join(import.meta.dir, "truth-table.json"), "utf8"),
) as TruthTable;

if (!existsSync(reference)) {
  console.error(
    `TAIR10 reference not found at ${reference}\n` +
      "Run `bun run fetch:test-data` first, or set TEST_TAIR10_REFERENCE.",
  );
  process.exit(1);
}

function sampleFromFilename(file: string): string {
  const parts = file.split("_");
  if (parts.length < 2 || !parts[1]) {
    throw new Error(`Cannot extract sample from filename: ${file}`);
  }
  return parts[1];
}

function matches(expected: Expected, observed: number): boolean {
  return Array.isArray(expected)
    ? observed >= expected[0] && observed <= expected[1]
    : observed === expected;
}

function formatExpected(expected: Expected): string {
  return Array.isArray(expected)
    ? `${expected[0]}-${expected[1]}`
    : String(expected);
}

const rows: {
  sample: string;
  file: string;
  expected: string;
  observed: number;
  match: boolean;
}[] = [];

const files = readdirSync(fastqDir)
  .filter((file) => file.endsWith(".fastq.gz"))
  .sort();

for (const file of files) {
  const sample = sampleFromFilename(file);

  if (sampleFilter && sample !== sampleFilter) continue;

  const expected = truth.border_sequence[sample];
  if (expected === undefined) continue;

  const workspace = path.join(
    workspaceRoot,
    file.replace(".fastq.gz", ""),
  );

  rmSync(workspace, { recursive: true, force: true });
  mkdirSync(workspace, { recursive: true });

  try {
    const result = await runInsertionPipeline({
      genomeFastaPath: reference,
      readsFastqPath: path.join(fastqDir, file),
      workspacePath: workspace,
      threads,
      mode: "border_sequence",
    });

    const counts = result.classifiedReads.reduce(
      (acc, read) => {
        acc[read.class] = (acc[read.class] ?? 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    const observed =
      (counts.genome_cassette_junction ?? 0) +
      (counts.genome_backbone_junction ?? 0);

    rows.push({
      sample,
      file,
      expected: formatExpected(expected),
      observed,
      match: matches(expected, observed),
    });
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
}

if (rows.length === 0) {
  console.error(
    sampleFilter
      ? `No truth-table entry matched sample "${sampleFilter}".`
      : "No samples matched the truth table.",
  );
  process.exit(1);
}

console.log(`\nTAIR10 reference: ${reference}`);
console.log(
  `Truth table: ${truth.provenance.status} — ${truth.provenance.notes}\n`,
);
console.table(rows);

const mismatches = rows.filter((row) => !row.match);

if (mismatches.length > 0) {
  console.log(
    `\n${mismatches.length} of ${rows.length} samples differ from the truth table.`,
  );
  console.log(
    "These are observations, not a pass/fail gate. Re-run with --strict only after the truth table is trusted.",
  );
} else {
  console.log(`\nAll ${rows.length} samples match the truth table.`);
}

if (strict && mismatches.length > 0) {
  process.exit(1);
}
