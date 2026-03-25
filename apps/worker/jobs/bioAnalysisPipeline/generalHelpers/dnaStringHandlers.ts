export function reverseComplement(seq: string) {
  const m: Record<string, string> = { A: "T", T: "A", C: "G", G: "C", N: "N" };
  return seq.split("").reverse().map(b => m[b] ?? "N").join("");
}

