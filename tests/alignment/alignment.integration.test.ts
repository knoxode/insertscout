import { expect, test } from "vitest";
import { runAlignment } from "server/jobs/AlignmentJob";
import { spawn } from "child_process";
import path from "path";

function runCommand(cmd: string, args: string[]) {
  return new Promise<string>((resolve, reject) => {
    const p = spawn(cmd, args);
    let out = "";

    p.stdout.on("data", (d) => (out += d.toString()));
    p.stderr.on("data", (d) => process.stderr.write(d));

    p.on("close", (code) => {
      if (code !== 0) reject(new Error(`${cmd} failed`));
      else resolve(out);
    });

    p.on("error", reject);
  });
}

function extractCoreAlignments(sam: string) {
  return sam
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const cols = line.split("\t");
      return {
        rname: cols[2],
        pos: Number(cols[3]),
        cigar: cols[5],
      };
    })
    .sort((a, b) => {
      if (a.rname !== b.rname) return a.rname.localeCompare(b.rname);
      if (a.pos !== b.pos) return a.pos - b.pos;
      return a.cigar.localeCompare(b.cigar);
    });
}

const cases = [
  {
    name: "Aq_TAIL_barcode28",
    fastq: "611842101_Aq_TAIL_barcode28.fastq.gz",
    bam: "611842101_Aq_TAIL_barcode28_sorted.bam",
  },
  {
    name: "At_TAIL_barcode27",
    fastq: "611842101_At_TAIL_barcode27.fastq.gz",
    bam: "611842101_At_TAIL_barcode27_sorted.bam",
  },
  {
    name: "Hs_TAIL_barcode29",
    fastq: "611842101_Hs_TAIL_barcode29.fastq.gz",
    bam: "611842101_Hs_TAIL_barcode29_sorted.bam",
  },
  {
    name: "Mp2_TAIL_barcode30",
    fastq: "611842101_Mp2_TAIL_barcode30.fastq.gz",
    bam: "611842101_Mp2_TAIL_barcode30_sorted.bam",
  },
];

test.each(cases)(
  "alignment matches expected output for %s",
  async ({ name, fastq, bam }) => {
    const outputPath = `/tmp/${name}-test-output.bam`;

    const fastqPath = path.resolve(
      `tests/alignment/test-data/input_fastq/${fastq}`
    );

    const referencePath = path.resolve(
      "tests/alignment/test-data/reference_genomes/TAIR10-1.fasta"
    );

    const expectedBamPath = path.resolve(
      `tests/alignment/test-data/bam/${bam}`
    );

    await runAlignment({
      fastqPath,
      referencePath,
      outputBam: outputPath,
      threads: 4
    });

    const actualSam = await runCommand("samtools", ["view", outputPath]);
    const expectedSam = await runCommand("samtools", ["view", expectedBamPath]);

    const actualCore = extractCoreAlignments(actualSam);
    const expectedCore = extractCoreAlignments(expectedSam);

    console.log(`${name} → actual:`, actualCore.length);
    console.log(`${name} → expected:`, expectedCore.length);

    expect(actualCore.slice(0, 100))
      .toEqual(expectedCore.slice(0, 100));
  },
  400000
);
