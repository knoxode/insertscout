export function reverseComplement(seq) {
    const m = { A: "T", T: "A", C: "G", G: "C", N: "N" };
    return seq.split("").reverse().map(b => m[b] ?? "N").join("");
}
