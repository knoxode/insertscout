import { gzipSync } from "node:zlib";

/**
 * Deterministic synthetic data for local development.
 *
 * This is deliberately tiny and reproducible. It is biologically *plausible*
 * (real T-DNA border sequences, coding-looking ORFs, junction-spanning reads)
 * but it is not a substitute for real reference data. The goal is to exercise
 * the UI, database, storage, and queue without committing large binaries.
 */

const FASTA_LINE_WIDTH = 60;

export type DemoGene = {
  chr: string;
  start: number; // 1-based, inclusive
  end: number; // 1-based, inclusive
  strand: "+" | "-";
  name: string;
};

export type DemoGenome = {
  records: { name: string; sequence: string }[];
  genes: DemoGene[];
  /** 0-based coordinate of the demo T-DNA insertion site on chr1. */
  insertionSite: number;
};

export type DemoPlasmid = {
  name: string;
  sequence: string;
  /** 0-based start of the T-DNA cassette (after the left border). */
  insertStart: number;
  /** 0-based end of the T-DNA cassette (after the right border). */
  insertEnd: number;
};

/** Left border repeat from Agrobacterium T-DNA. */
const LEFT_BORDER = "TGGCAGGATATATTGTGGTGTAAAC";
/** Right border repeat from Agrobacterium T-DNA. */
const RIGHT_BORDER = "TGGCAGGATATATACCGTTGTAATT";

function mulberry32(seed: number) {
  let state = seed >>> 0;

  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomDNA(length: number, random: () => number) {
  const bases = "ACGT";
  let out = "";

  for (let i = 0; i < length; i++) {
    out += bases[Math.floor(random() * bases.length)];
  }

  return out;
}

export function reverseComplement(sequence: string) {
  const complement: Record<string, string> = {
    A: "T",
    C: "G",
    G: "C",
    T: "A",
    N: "N",
  };

  return sequence
    .split("")
    .reverse()
    .map((base) => complement[base] ?? "N")
    .join("");
}

function replaceAt(sequence: string, start1: number, replacement: string) {
  const start = start1 - 1;
  return (
    sequence.slice(0, start) +
    replacement +
    sequence.slice(start + replacement.length)
  );
}

function wrapSequence(sequence: string, width = FASTA_LINE_WIDTH) {
  const lines: string[] = [];

  for (let i = 0; i < sequence.length; i += width) {
    lines.push(sequence.slice(i, i + width));
  }

  return lines.join("\n");
}

export function buildFasta(records: { name: string; sequence: string }[]) {
  let fasta = "";
  let offset = 0;
  const fai: string[] = [];

  for (const record of records) {
    const header = `>${record.name}\n`;
    fasta += header;
    offset += Buffer.byteLength(header);

    const body = `${wrapSequence(record.sequence)}\n`;
    fai.push(
      [
        record.name,
        record.sequence.length,
        offset,
        FASTA_LINE_WIDTH,
        FASTA_LINE_WIDTH + 1,
      ].join("\t"),
    );

    fasta += body;
    offset += Buffer.byteLength(body);
  }

  return {
    fasta,
    fai: `${fai.join("\n")}\n`,
  };
}

export function buildDemoGenome(): DemoGenome {
  const random = mulberry32(0x1a2b3c4d);
  const chr1 = randomDNA(24_000, random);
  const chr2 = randomDNA(12_000, random);

  const genes: DemoGene[] = [
    { chr: "chr1", start: 8_001, end: 9_000, strand: "+", name: "DEMO1" },
    { chr: "chr1", start: 10_001, end: 11_000, strand: "+", name: "DEMO2" },
    { chr: "chr1", start: 16_001, end: 17_000, strand: "-", name: "DEMO3" },
    { chr: "chr2", start: 4_001, end: 5_000, strand: "+", name: "DEMO4" },
  ];

  const sequences: Record<string, string> = { chr1, chr2 };

  for (const gene of genes) {
    const sequence = sequences[gene.chr]!;
    // Give each feature a plausible start and stop codon. This is not a real
    // ORF, but it keeps the sequence from looking like pure noise.
    sequences[gene.chr] = replaceAt(sequence, gene.start, "ATG");
    sequences[gene.chr] = replaceAt(
      sequences[gene.chr]!,
      gene.end - 2,
      "TAA",
    );
  }

  return {
    records: [
      { name: "chr1", sequence: sequences.chr1! },
      { name: "chr2", sequence: sequences.chr2! },
    ],
    genes,
    insertionSite: 10_000,
  };
}

export function buildDemoPlasmid(): DemoPlasmid {
  const random = mulberry32(0x5e6f7a8b);
  const backbone = randomDNA(2_400, random);
  // A coding-looking selectable marker: ATG + 597 bp + TAA.
  const marker = `ATG${randomDNA(597, random)}TAA`;
  const stuffer = randomDNA(300, random);

  const sequence = `${LEFT_BORDER}${backbone}${marker}${RIGHT_BORDER}${stuffer}`;
  const insertStart = LEFT_BORDER.length;
  const insertEnd =
    LEFT_BORDER.length + backbone.length + marker.length + RIGHT_BORDER.length;

  return {
    name: "pDemo-TDNA",
    sequence,
    insertStart,
    insertEnd,
  };
}

export function buildDemoAnnotation(genome: DemoGenome) {
  const lines = [
    "##gff-version 3",
    "##sequence-region chr1 1 24000",
    "##sequence-region chr2 1 12000",
  ];

  genome.genes.forEach((gene, index) => {
    const n = index + 1;
    const geneId = `gene${n}`;
    const transcriptId = `transcript${n}`;
    const exonId = `exon${n}`;
    const cdsId = `cds${n}`;

    lines.push(
      [
        gene.chr,
        "demo",
        "gene",
        gene.start,
        gene.end,
        ".",
        gene.strand,
        ".",
        `ID=${geneId};Name=${gene.name}`,
      ].join("\t"),
    );
    lines.push(
      [
        gene.chr,
        "demo",
        "mRNA",
        gene.start,
        gene.end,
        ".",
        gene.strand,
        ".",
        `ID=${transcriptId};Parent=${geneId}`,
      ].join("\t"),
    );
    lines.push(
      [
        gene.chr,
        "demo",
        "exon",
        gene.start,
        gene.end,
        ".",
        gene.strand,
        ".",
        `ID=${exonId};Parent=${transcriptId}`,
      ].join("\t"),
    );
    lines.push(
      [
        gene.chr,
        "demo",
        "CDS",
        gene.start,
        gene.end,
        ".",
        gene.strand,
        "0",
        `ID=${cdsId};Parent=${transcriptId}`,
      ].join("\t"),
    );
  });

  return `${lines.join("\n")}\n`;
}

export function buildCombinedReference(
  genome: DemoGenome,
  plasmid: DemoPlasmid,
) {
  return buildFasta([
    ...genome.records,
    { name: plasmid.name, sequence: plasmid.sequence },
  ]);
}

export type DemoFastqOptions = {
  seed: number;
  readCount?: number;
  readLength?: number;
};

export function buildDemoFastq(
  genome: DemoGenome,
  plasmid: DemoPlasmid,
  options: DemoFastqOptions,
) {
  const readCount = options.readCount ?? 180;
  const readLength = options.readLength ?? 300;
  const random = mulberry32(options.seed);
  const chr1 = genome.records.find((record) => record.name === "chr1")!.sequence;
  const chr2 = genome.records.find((record) => record.name === "chr2")!.sequence;

  const records: string[] = [];
  const quality = "I".repeat(readLength);

  const add = (sequence: string, label: string) => {
    const name = `${label}_${records.length + 1}`;
    records.push(`@${name}\n${sequence}\n+\n${quality}\n`);
  };

  const half = Math.floor(readLength / 2);

  for (let i = 0; i < readCount; i++) {
    const roll = random();

    if (roll < 0.05) {
      // Left junction: genome upstream of the insertion, then T-DNA.
      const upstream = chr1.slice(
        genome.insertionSite - half,
        genome.insertionSite,
      );
      const tDna = plasmid.sequence.slice(0, readLength - half);
      add(`${upstream}${tDna}`, "junction_left");
      continue;
    }

    if (roll < 0.1) {
      // Right junction: T-DNA right border, then genome downstream.
      const tDna = plasmid.sequence.slice(
        plasmid.insertEnd - (readLength - half),
        plasmid.insertEnd,
      );
      const downstream = chr1.slice(
        genome.insertionSite,
        genome.insertionSite + half,
      );
      add(`${tDna}${downstream}`, "junction_right");
      continue;
    }

    if (roll < 0.2) {
      // Plasmid-only reads.
      const start = Math.floor(
        random() * Math.max(1, plasmid.sequence.length - readLength),
      );
      let sequence = plasmid.sequence.slice(start, start + readLength);

      if (random() < 0.5) {
        sequence = reverseComplement(sequence);
      }

      add(sequence, "plasmid");
      continue;
    }

    // Genome reads, mostly chr1.
    const source = random() < 0.8 ? chr1 : chr2;
    const start = Math.floor(
      random() * Math.max(1, source.length - readLength),
    );
    let sequence = source.slice(start, start + readLength);

    if (random() < 0.5) {
      sequence = reverseComplement(sequence);
    }

    add(sequence, source === chr1 ? "chr1" : "chr2");
  }

  return gzipSync(records.join(""));
}
