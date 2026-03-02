import { expect, test } from "vitest";
import path from "path";
import { runAlignment } from "server/jobs/AlignmentJob";
import { runCommand } from "../helpers/runCommand";
import { extractCoreAlignments } from "../helpers/extractCoreAlignments";
import { getReferencePath } from "../helpers/reference";
import { alignmentCases } from "./fixtures";

const referencePath = getReferencePath();

test.each(alignmentCases)(
  "alignment matches expected output for %s",
  async ({ name, fastq, bam }) => {
    const outputPath = `/tmp/${name}-test-output.bam`;

    const fastqPath = path.resolve(
      `tests/alignment/test-data/input_fastq/${fastq}`
    );

    const expectedBamPath = path.resolve(
      `tests/alignment/test-data/bam/${bam}`
    );

    await runAlignment({
      fastqPath,
      referencePath,
      outputBam: outputPath,
      threads: 1,
    });

    const actualSam = await runCommand("samtools", ["view", outputPath]);
    const expectedSam = await runCommand("samtools", ["view", expectedBamPath]);

    const actualCore = extractCoreAlignments(actualSam);
    const expectedCore = extractCoreAlignments(expectedSam);

    expect(actualCore.slice(0, 100))
      .toEqual(expectedCore.slice(0, 100));
  },
  400000
);
