import readSingleFastaSequence from "./generalHelpers/readSingleStringFasta";
import type { RotatedPlasmidModel, BorderHit } from "./generalHelpers/plasmidRelatedTypes";
import { findBorderHits, circularDiff } from "./generalHelpers/plasmidRelatedHelpers";
import { logger } from "../../worker/logger";

const MIN_CASSETTE = 100;
const MAX_CASSETTE = 100_000;

// A T-DNA construct is often uploaded as the linear T-DNA fragment rather
// than the whole binary vector. In that case the two borders sit near
// opposite ends and the short wrap-around arc is the artificial junction
// between the fragment ends, not the T-DNA.
const NEAR_END_FRACTION = 0.05;
const NEAR_END_MIN = 50;

function nearEnd(position: number, length: number): boolean {
  const margin = Math.max(NEAR_END_MIN, Math.round(length * NEAR_END_FRACTION));
  return position <= margin || position >= length - margin;
}

function bordersAreAtOppositeEnds(
  lb: BorderHit,
  rb: BorderHit,
  length: number,
): boolean {
  if (!nearEnd(lb.position, length) || !nearEnd(rb.position, length)) {
    return false;
  }

  // Both near the same end is not the linear-fragment case.
  const separation = Math.abs(lb.position - rb.position);
  return separation > length / 2;
}

/**
 * The two borders divide a circular construct into two arcs. The T-DNA is
 * the arc that runs from LB to RB (or RB to LB) containing the cassette.
 *
 * - For a full binary vector, the T-DNA is normally the shorter arc.
 * - For a linear T-DNA fragment uploaded on its own, the borders sit at
 *   opposite ends and the T-DNA is the long arc; the short arc is just the
 *   artificial join between the fragment ends.
 */
function chooseCassetteArc(
  lb: BorderHit,
  rb: BorderHit,
  length: number,
): { start: number; length: number; longArc: boolean } {
  const lbToRb = circularDiff(lb.position, rb.position, length);
  const rbToLb = length - lbToRb;

  if (bordersAreAtOppositeEnds(lb, rb, length)) {
    return lbToRb >= rbToLb
      ? { start: lb.position, length: lbToRb, longArc: true }
      : { start: rb.position, length: rbToLb, longArc: true };
  }

  return lbToRb <= rbToLb
    ? { start: lb.position, length: lbToRb, longArc: false }
    : { start: rb.position, length: rbToLb, longArc: false };
}

export async function detectCassetteFromFasta(
  fastaPath: string,
): Promise<RotatedPlasmidModel> {

  const log = (msg: string) => logger.debug(msg);

  const maxMismatches = 2;

  log(`Reading FASTA: ${fastaPath}`);

  const seq = await readSingleFastaSequence(fastaPath);
  const L = seq.length;

  log(`Sequence length: ${L}`);

  const hits = findBorderHits(seq, maxMismatches);

  log(`Raw border hits found: ${hits.length}`);

  if (hits.length > 0) {
    for (const h of hits) {
      log(
        `Hit → pos=${h.position}, strand=${h.strand}, mismatches=${h.mismatches}`
      );
    }
  }

  if (hits.length < 2) {
    log(`FAIL: <2 border hits`);
    throw new Error(`Expected ≥2 border hits; found ${hits.length}`);
  }

  let best: {
    LB: BorderHit;
    RB: BorderHit;
    cassetteStart: number;
    cassetteLength: number;
    longArc: boolean;
    score: number;
  } | null = null;

  for (let i = 0; i < hits.length; i++) {
    for (let j = i + 1; j < hits.length; j++) {

      const a = hits[i];
      const b = hits[j];

      if (!a || !b) continue;
      if (a.type === b.type) continue;

      const lb = a.type === "LB" ? a : b;
      const rb = a.type === "RB" ? a : b;

      const arc = chooseCassetteArc(lb, rb, L);

      if (arc.length < MIN_CASSETTE || arc.length > MAX_CASSETTE) {
        log(
          `Pair rejected (cassette length out of bounds): ${arc.length}`
        );
        continue;
      }

      // Mismatches dominate; the arc-length term only breaks ties.
      const score =
        (a.mismatches + b.mismatches) * 10 +
        arc.length / L;

      log(
        `Pair candidate: (${lb.position}, ${rb.position}) ` +
        `cassetteLength=${arc.length}, longArc=${arc.longArc}, score=${score}`
      );

      if (!best || score < best.score) {
        best = {
          LB: lb,
          RB: rb,
          cassetteStart: arc.start,
          cassetteLength: arc.length,
          longArc: arc.longArc,
          score,
        };
      }
    }
  }

  if (!best) {
    log("FAIL: No biologically plausible border pair found.");
    throw new Error("No biologically plausible border pair found.");
  }

  log(
    `Selected pair → LB=${best.LB.position}, RB=${best.RB.position}, ` +
    `cassetteLength=${best.cassetteLength}, longArc=${best.longArc}`
  );

  const { LB, RB, cassetteStart, cassetteLength } = best;

  const rotatedSequence =
    seq.slice(cassetteStart) + seq.slice(0, cassetteStart);

  log(`Rotation offset: ${cassetteStart}`);

  return {
    originalLength: L,
    rotationOffset: cassetteStart,
    rotatedSequence,

    LB,
    RB,

    cassette: {
      start: 0,
      end: cassetteLength,
      length: cassetteLength,
      sequence: rotatedSequence.slice(0, cassetteLength),
    },

    backbone: {
      start: cassetteLength,
      end: L,
      length: L - cassetteLength,
    },
  };
}
