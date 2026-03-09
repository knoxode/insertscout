export interface BorderHit {
  position: number;      // motif start (0-based)
  strand: "+" | "-";
  mismatches: number;
  sequence: string;      // actual sequence in plasmid
  type: string;
  variant: string;
}

export interface BorderMotif {
  type: "RB" | "LB";
  name: string;
  sequence: string;
}


export interface RotatedPlasmidModel {
  originalLength: number;
  rotationOffset: number;   // how much we rotated left
  rotatedSequence: string;  // sequence used for reference

  LB: BorderHit;
  RB: BorderHit;

  cassette: {
    start: 0;               // always 0 after rotation
    end: number;
    length: number;
    sequence: string;
  };

  backbone: {
    start: number;
    end: number;
    length: number;
  };
}
