import { afterAll, describe, expect, it } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

import BuildCombinedReference from "../../../apps/worker/jobs/bioAnalysisPipeline/combineReferences/buildCombinedReference";
import { runAlignmentBAM } from "../../../apps/worker/jobs/bioAnalysisPipeline/combineReferences/buildCombinedAlignmentBAM";
import { streamSamSegments } from "../../../apps/worker/jobs/bioAnalysisPipeline/generalHelpers/parseSAM";
import { BORDER_LIBRARY } from "../../../apps/worker/jobs/bioAnalysisPipeline/generalHelpers/plasmidRelatedHelpers";
import { classifyReads } from "../../../apps/worker/jobs/bioAnalysisPipeline/postAlignAnalysis/classifyReads";
import { identInsertLoc } from "../../../apps/worker/jobs/bioAnalysisPipeline/postAlignAnalysis/identifyInsertionLoc";
import { rescueClippedFlanks } from "../../../apps/worker/jobs/bioAnalysisPipeline/postAlignAnalysis/rescueClippedFlanks";
import type { ExtractOpts } from "../../../apps/worker/jobs/bioAnalysisPipeline/types";

const hasTools = (() => {
  const minimap = spawnSync("minimap2", ["--version"], { stdio: "ignore" });
  const samtools = spawnSync("samtools", ["--version"], { stdio: "ignore" });
  return minimap.status === 0 && samtools.status === 0;
})();

const describeOrSkip = hasTools ? describe : describe.skip;

const RB = BORDER_LIBRARY.find((motif) => motif.type === "RB")!.sequence;
const LB = BORDER_LIBRARY.find((motif) => motif.type === "LB")!.sequence;

// A deterministic sequence generator keeps the fixture stable across runs.
function makeRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0xffffffff;
  };
}

function randomDna(length: number, rand: () => number): string {
  const bases = "ACGT";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += bases[Math.floor(rand() * 4)]!;
  }
  return out;
}

function fastq(reads: Array<{ name: string; seq: string }>): string {
  return (
    reads
      .map(
        (read) =>
          `@${read.name}\n${read.seq}\n+\n${"I".repeat(read.seq.length)}`,
      )
      .join("\n") + "\n"
  );
}

type PipelineResult = {
  loci: Awaited<ReturnType<typeof identInsertLoc>>;
  rescued: number;
};

async function runSyntheticPipeline(args: {
  workspace: string;
  combinedReferencePath: string;
  cassetteLength: number;
  backboneStart: number;
  originalPlasmidLength: number;
  reads: Array<{ name: string; seq: string }>;
}): Promise<PipelineResult> {
  const fastqPath = join(args.workspace, `reads-${Date.now()}.fastq`);
  await writeFile(fastqPath, fastq(args.reads));

  const { bamPath } = await runAlignmentBAM({
    fastqPath,
    referencePath: args.combinedReferencePath,
    outputPath: join(args.workspace, `alignment-${Date.now()}`),
    threads: 2,
  });

  const opts: Required<ExtractOpts> = {
    minMapQ: 10,
    minAlignLength: 0,
    minReadGap: 10,
    softClipThreshold: 20,
  };

  const readMap = await streamSamSegments(bamPath, opts);
  const classified = classifyReads(readMap, opts, {
    cassetteStart: 0,
    cassetteEnd: args.cassetteLength,
    backboneStart: args.backboneStart,
    plasmidLength: args.originalPlasmidLength,
  });

  const rescue = await rescueClippedFlanks({
    readMap,
    classifiedReads: classified,
    referencePath: args.combinedReferencePath,
    workspacePath: args.workspace,
    threads: 2,
    cassetteLength: args.cassetteLength,
  });

  const loci = identInsertLoc(
    readMap,
    classified,
    50,
    2,
    new Set(rescue.rescuedReadIds),
  );

  return { loci, rescued: rescue.rescuedReadIds.length };
}

const workspaces: string[] = [];

async function makeWorkspace(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "insertscout-bio-ci-"));
  workspaces.push(dir);
  return dir;
}

async function makeReferences(workspace: string) {
  const rand = makeRandom(20261205);

  const genome = randomDna(20_000, rand);
  const tdna =
    randomDna(300, rand) + RB + randomDna(6_000, rand) + LB + randomDna(300, rand);

  const genomePath = join(workspace, "genome.fasta");
  const tdnaPath = join(workspace, "tdna.fasta");
  await writeFile(genomePath, `>synth_chr1\n${genome}\n`);
  await writeFile(tdnaPath, `>synth_tdna\n${tdna}\n`);

  const combined = await BuildCombinedReference({
    genomeFastaPath: genomePath,
    assemblyFastaPath: tdnaPath,
    workspacePath: join(workspace, "reference"),
  });

  return { genome, combined };
}

afterAll(async () => {
  await Promise.all(
    workspaces.map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

describeOrSkip("synthetic biological inference", () => {
  it("detects a cassette/genome junction that must be detectable", async () => {
    const workspace = await makeWorkspace();
    const { genome, combined } = await makeReferences(workspace);

    // A linear T-DNA with borders near opposite ends must be modelled as
    // the long arc, not the short artificial join.
    expect(combined.cassetteLength).toBeGreaterThan(5_000);
    expect(combined.cassetteLength + 500).toBeLessThan(
      combined.originalPlasmidLength,
    );

    const insertion = 10_000;
    const rotated = combined.rotatedPlasmidSequence;
    const reads: Array<{ name: string; seq: string }> = [];

    // Positive controls: reads spanning the cassette/genome boundary.
    for (const flank of [180, 220, 260]) {
      reads.push({
        name: `junction_left_${flank}`,
        seq: genome.slice(insertion - flank, insertion) + rotated.slice(0, 240),
      });
      reads.push({
        name: `junction_right_${flank}`,
        seq: rotated.slice(0, 240) + genome.slice(insertion, insertion + flank),
      });
    }

    // Non-informative products that must not create a cassette call.
    for (let i = 0; i < 6; i++) {
      reads.push({
        name: `cassette_only_${i}`,
        seq: rotated.slice(400 + i * 20, 400 + i * 20 + 240),
      });
    }
    for (let i = 0; i < 8; i++) {
      reads.push({
        name: `genome_only_${i}`,
        seq: genome.slice(1_500 + i * 400, 1_500 + i * 400 + 240),
      });
    }

    const { loci } = await runSyntheticPipeline({
      workspace,
      combinedReferencePath: combined.combinedReferencePath,
      cassetteLength: combined.cassetteLength,
      backboneStart: combined.backboneStart,
      originalPlasmidLength: combined.originalPlasmidLength,
      reads,
    });

    const cassetteLoci = loci.filter(
      (locus) => (locus.kind ?? "cassette") === "cassette",
    );

    expect(cassetteLoci.length).toBeGreaterThan(0);

    const nearInsertion = cassetteLoci.find(
      (locus) =>
        locus.chr === "synth_chr1" &&
        Math.abs(locus.position - insertion) <= 60,
    );

    expect(nearInsertion).toBeDefined();
    expect(nearInsertion!.support).toBeGreaterThanOrEqual(2);
    expect(nearInsertion!.confidence).toBe("high");
  }, 120_000);

  it("returns no locus when the library has no junction reads", async () => {
    const workspace = await makeWorkspace();
    const { genome, combined } = await makeReferences(workspace);

    const rotated = combined.rotatedPlasmidSequence;
    const reads: Array<{ name: string; seq: string }> = [];

    // T-DNA-cassette-only and T-DNA-backbone-only products.
    for (let i = 0; i < 6; i++) {
      reads.push({
        name: `cassette_only_${i}`,
        seq: rotated.slice(400 + i * 20, 400 + i * 20 + 240),
      });
      reads.push({
        name: `backbone_only_${i}`,
        seq: rotated.slice(
          combined.backboneStart + i * 10,
          combined.backboneStart + i * 10 + 240,
        ),
      });
    }

    // Plant-genome-only products.
    for (let i = 0; i < 8; i++) {
      reads.push({
        name: `genome_only_${i}`,
        seq: genome.slice(1_500 + i * 400, 1_500 + i * 400 + 240),
      });
    }

    const { loci } = await runSyntheticPipeline({
      workspace,
      combinedReferencePath: combined.combinedReferencePath,
      cassetteLength: combined.cassetteLength,
      backboneStart: combined.backboneStart,
      originalPlasmidLength: combined.originalPlasmidLength,
      reads,
    });

    expect(
      loci.filter((locus) => (locus.kind ?? "cassette") === "cassette"),
    ).toHaveLength(0);
  }, 120_000);

  it("reports backbone junctions separately and never as cassette insertions", async () => {
    const workspace = await makeWorkspace();
    const { genome, combined } = await makeReferences(workspace);

    const insertion = 10_000;
    const rotated = combined.rotatedPlasmidSequence;
    const backbone = rotated.slice(
      combined.backboneStart,
      combined.backboneStart + 240,
    );

    const reads: Array<{ name: string; seq: string }> = [];
    for (const flank of [180, 220, 260]) {
      reads.push({
        name: `backbone_left_${flank}`,
        seq: genome.slice(insertion - flank, insertion) + backbone,
      });
      reads.push({
        name: `backbone_right_${flank}`,
        seq: backbone + genome.slice(insertion, insertion + flank),
      });
    }

    const { loci } = await runSyntheticPipeline({
      workspace,
      combinedReferencePath: combined.combinedReferencePath,
      cassetteLength: combined.cassetteLength,
      backboneStart: combined.backboneStart,
      originalPlasmidLength: combined.originalPlasmidLength,
      reads,
    });

    const cassetteLoci = loci.filter(
      (locus) => (locus.kind ?? "cassette") === "cassette",
    );
    const backboneLoci = loci.filter((locus) => locus.kind === "backbone");

    expect(cassetteLoci).toHaveLength(0);
    expect(backboneLoci.length).toBeGreaterThan(0);
  }, 120_000);
});
