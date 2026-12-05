export type InsertionLocusKind = "cassette" | "backbone";
export type InsertionLocusConfidence = "high" | "low";

export type InsertionLocus = {
  chr: string;
  strand: "+" | "-";
  position: number;
  positions: number[];
  supportingReads: string[];
  support: number;
  /**
   * "cassette" is a junction between the plant genome and the T-DNA region
   * between the borders. "backbone" is vector backbone outside the borders.
   * Older runs may omit this field; treat it as "cassette".
   */
  kind?: InsertionLocusKind;
  /**
   * "high" requires at least the configured minimum number of supporting
   * reads. Single-read calls are kept but marked "low". Older runs may omit
   * this field; treat it as "high".
   */
  confidence?: InsertionLocusConfidence;
  /**
   * True when at least one supporting read was recovered by realigning a
   * soft-clipped flank. Those reads looked like a TAIL-PCR artefact class
   * (T-DNA-only or genome-only) in the primary alignment.
   */
  rescued?: boolean;
  /** Number of supporting reads that were recovered from soft clips. */
  rescuedSupport?: number;
};
