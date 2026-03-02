export function extractCoreAlignments(sam: string) {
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
