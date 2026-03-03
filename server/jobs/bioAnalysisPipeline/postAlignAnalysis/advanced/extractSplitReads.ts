import fs from "fs";
import readline from "readline";
import { AlignmentSegment, SplitRead } from "./../types";

export type ExtractOpts = {
  minMapQ?: number;        // default 0
  minAlignLength?: number; // default 0 (bp)
};

export default async function extractSplitReadsFromPAF(
  inputPafPath: string,
  opts: ExtractOpts = {}
): Promise<SplitRead[]> {
  const minMapQ = opts.minMapQ ?? 0;
  const minAlignLength = opts.minAlignLength ?? 0;

  const readMap = new Map<string, AlignmentSegment[]>();

  const rl = readline.createInterface({
    input: fs.createReadStream(inputPafPath),
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    if (!line || line.startsWith("#")) continue;
    const fields = line.split("\t");
    if (fields.length < 12) continue;

    const [
      qname,
      qlenStr,
      qstartStr,
      qendStr,
      strand,
      tname,
      tlenStr,
      tstartStr,
      tendStr,
      nmatchesStr,
      alnLenStr,
      mapqStr,
      ...tags
    ] = fields;

    const readLength = Number(qlenStr);
    const readStart = Number(qstartStr);
    const readEnd = Number(qendStr);
    const refName = tname;
    const refLength = Number(tlenStr);
    const refStart = Number(tstartStr);
    const refEnd = Number(tendStr);
    const mapQ = Number(mapqStr) || 0;
    const alnLen = Number(alnLenStr) || undefined;

    // find cg:Z: tag for CIGAR (if present)
    const cgTag = tags.find(t => t.startsWith("cg:Z:"));
    const cigar = cgTag ? cgTag.slice(5) : undefined;

    // quick filters
    if (mapQ < minMapQ) continue;
    if (alnLen !== undefined && alnLen < minAlignLength) continue;
    // ignore degenerate alignments
    if (readEnd <= readStart || refEnd <= refStart) continue;

    const seg: AlignmentSegment = {
      readId: qname,
      readLength,
      readStart,
      readEnd,
      refName,
      refLength,
      refStart,
      refEnd,
      strand: (strand === "+" ? "+" : "-"),
      mapQ,
      cigar,
      alnLen,
    };

    if (!readMap.has(qname)) readMap.set(qname, []);
    readMap.get(qname)!.push(seg);
  }

  // build SplitRead array, sort segments by readStart for each read
  const splitReads: SplitRead[] = [];
  for (const [readId, segments] of readMap.entries()) {
    segments.sort((a, b) => a.readStart - b.readStart);
    splitReads.push({ readId, segments });
  }

  return splitReads;
}
