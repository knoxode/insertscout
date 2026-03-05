import { spawn } from "child_process";
import readline from "readline";
import { AlignmentSegment, SplitRead } from "./types";

export type ExtractOpts = {
  minMapQ?: number;
  minAlignLength?: number;
  minReadGap?: number;
  softClipThreshold?: number;
};

function parseCigar(cigar: string) {
  const ops = cigar.match(/(\d+)([MIDNSHP=X])/g) || [];
  let readConsumed = 0;
  let leftClip = 0;
  let rightClip = 0;

  ops.forEach((op, i) => {
    const match = op.match(/(\d+)([MIDNSHP=X])/);
    if (!match) return;

    const len = Number(match[1]);
    const code = match[2];

    if (i === 0 && code === "S") leftClip = len;
    if (i === ops.length - 1 && code === "S") rightClip = len;

    if (["M", "I", "S", "=", "X"].includes(code)) {
      readConsumed += len;
    }
  });

  return {
    readStart: leftClip,
    readEnd: readConsumed - rightClip,
    readLength: readConsumed,
    leftClip,
    rightClip
  };
}

export default async function extractSplitReadsFromBAM(
  bamPath: string,
  opts: ExtractOpts = {}
): Promise<SplitRead[]> {

  const minMapQ = opts.minMapQ ?? 0;
  const minAlignLength = opts.minAlignLength ?? 0;
  const minReadGap = opts.minReadGap ?? 10;
  const softClipThreshold = opts.softClipThreshold ?? 50;

  const readMap = new Map<string, AlignmentSegment[]>();

  // Use samtools view to stream SAM text
  const samtools = spawn("samtools", ["view", bamPath]);

  const rl = readline.createInterface({
    input: samtools.stdout,
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    if (!line || line.startsWith("@")) continue;

    const fields = line.split("\t");
    if (fields.length < 11) continue;

    const [
      qname,
      flagStr,
      rname,
      posStr,
      mapqStr,
      cigar,
      rnext,
      pnext,
      tlen,
      seq,
      qual,
      ...tags
    ] = fields;

    const flag = Number(flagStr);
    const mapQ = Number(mapqStr);
    const refStart = Number(posStr) - 1; // SAM is 1-based

    // Ignore unmapped
    if (flag & 0x4) continue;

    // Ignore secondary alignments (optional)
    if (flag & 0x100) continue;

    if (mapQ < minMapQ) continue;
    if (!cigar || cigar === "*") continue;

    const {
      readStart,
      readEnd,
      readLength,
      leftClip,
      rightClip
    } = parseCigar(cigar);

    const refConsumed = cigar
      .match(/(\d+)([MDN=X])/g)
      ?.reduce((sum, op) => {
        const m = op.match(/(\d+)([MDN=X])/);
        return m ? sum + Number(m[1]) : sum;
      }, 0) ?? 0;

    const refEnd = refStart + refConsumed;

    const alnLen = readEnd - readStart;

    if (alnLen < minAlignLength) continue;

    const seg: AlignmentSegment = {
      readId: qname,
      readLength,
      readStart,
      readEnd,
      refName: rname,
      refLength: 0, // not available directly; optional
      refStart,
      refEnd,
      strand: (flag & 0x10) ? "-" : "+",
      mapQ,
      cigar,
      alnLen,
      // optional extensions
      // @ts-ignore
      leftClip,
      // @ts-ignore
      rightClip
    };

    if (!readMap.has(qname)) readMap.set(qname, []);
    readMap.get(qname)!.push(seg);
  }

  const splitReads: SplitRead[] = [];

  for (const [readId, segments] of readMap.entries()) {

    if (segments.length < 1) continue;

    segments.sort((a, b) => a.readStart - b.readStart);

    // Remove overlapping segments
    const cleaned: AlignmentSegment[] = [];
    for (const seg of segments) {
      if (cleaned.length === 0) {
        cleaned.push(seg);
        continue;
      }
      const prev = cleaned[cleaned.length - 1];
      if (seg.readStart >= prev.readEnd) {
        cleaned.push(seg);
      }
    }

    const hasReferenceSwitch = cleaned.some((seg, i) =>
      i > 0 && seg.refName !== cleaned[i - 1].refName
    );

    const hasReadGap = cleaned.some((seg, i) =>
      i > 0 && (seg.readStart - cleaned[i - 1].readEnd) >= minReadGap
    );

    const hasLargeSoftClip = cleaned.some(seg =>
      (seg as any).leftClip >= softClipThreshold ||
      (seg as any).rightClip >= softClipThreshold
    );

    if (
      (hasReferenceSwitch && hasReadGap) ||
      hasLargeSoftClip
    ) {
      splitReads.push({
        readId,
        segments: cleaned
      });
    }
  }

  return splitReads;
}
