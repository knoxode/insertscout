import { afterAll, describe, expect, it } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { detectCassetteFromFasta } from "../../apps/worker/jobs/bioAnalysisPipeline/tDNABorderDetector";
import { BORDER_LIBRARY } from "../../apps/worker/jobs/bioAnalysisPipeline/generalHelpers/plasmidRelatedHelpers";

const RB = BORDER_LIBRARY.find((motif) => motif.type === "RB")!.sequence;
const LB = BORDER_LIBRARY.find((motif) => motif.type === "LB")!.sequence;

const dirs: string[] = [];

async function writeFasta(sequence: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "insertscout-border-"));
  dirs.push(dir);
  const path = join(dir, "construct.fasta");
  await writeFile(path, `>construct\n${sequence}\n`);
  return path;
}

function fill(base: string, length: number): string {
  if (length <= 0) return "";
  return base.repeat(Math.ceil(length / base.length)).slice(0, length);
}

afterAll(async () => {
  await Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("T-DNA border model", () => {
  it("uses the long arc when the borders sit at opposite ends of a linear T-DNA", async () => {
    const prefix = fill("A", 100);
    const interior = fill("CGT", 3000);
    const suffix = fill("G", 20);
    const sequence = `${prefix}${RB}${interior}${LB}${suffix}`;

    const model = await detectCassetteFromFasta(await writeFasta(sequence));

    // RB at 100, LB at 3125. The short wrap-around arc (145 bp) is the
    // artificial join; the T-DNA is the 3025 bp arc between the borders.
    expect(model.rotationOffset).toBe(100);
    expect(model.cassette.length).toBe(3025);
    expect(model.backbone.length).toBe(145);
    expect(model.cassette.sequence.startsWith(RB)).toBe(true);
    expect(model.cassette.sequence.includes(interior.slice(0, 50))).toBe(true);
  });

  it("keeps the short arc for a full circular vector", async () => {
    const before = fill("ACG", 1000);
    const interior = fill("TGA", 475);
    const after = fill("GCA", 3500);
    const sequence = `${before}${RB}${interior}${LB}${after}`;

    const model = await detectCassetteFromFasta(await writeFasta(sequence));

    // RB at 1000, LB at 1500. Neither is near an end, so the 500 bp arc
    // between the borders (RB → LB) is the cassette.
    expect(model.cassette.length).toBe(500);
    expect(model.rotationOffset).toBe(1000);
    expect(model.LB.type).toBe("LB");
    expect(model.RB.type).toBe("RB");
  });
});
