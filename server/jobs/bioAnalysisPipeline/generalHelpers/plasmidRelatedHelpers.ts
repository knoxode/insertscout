export const RB_BORDER = "TGACAGGATATATTGGCGGGTAAAC";
export const LB_BORDER = "TGGCAGGATATATTGTGGTGTAAAC";

import { reverseComplement } from "../generalHelpers/dnaStringHandlers";
import { BorderHit, } from "../generalHelpers/plasmidRelatedTypes";
export function hamming(a: string, b: string) {
  let mm = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) mm++;
  }
  return mm;
}

export function circularDiff(a: number, b: number, L: number) {
  return ((b - a) % L + L) % L;
}

export function extractArc(seq: string, start: number, length: number) {
  const L = seq.length;
  const end = (start + length) % L;
  if (start < end) return seq.slice(start, end);
  return seq.slice(start) + seq.slice(0, end);
}

export function findBorderHits(seq: string, maxMismatches: number) {
  const hits: BorderHit[] = [];
  const L = seq.length;

  const motifs = [
    { name: "RB", seq: RB_BORDER },
    { name: "LB", seq: LB_BORDER },
  ];

  for (const motif of motifs) {
    const m = motif.seq.length;
    const rc = reverseComplement(motif.seq);

    for (let i = 0; i <= L - m; i++) {
      const window = seq.slice(i, i + m).toUpperCase();

      const mmF = hamming(window, motif.seq);
      if (mmF <= maxMismatches) {
        hits.push({
          position: i,
          strand: "+",
          mismatches: mmF,
          sequence: window,
          type: motif.name,
        });
      }

      const mmR = hamming(window, rc);
      if (mmR <= maxMismatches) {
        hits.push({
          position: i,
          strand: "-",
          mismatches: mmR,
          sequence: window,
          type: motif.name,
        });
      }
    }
  }

  return hits;
}
