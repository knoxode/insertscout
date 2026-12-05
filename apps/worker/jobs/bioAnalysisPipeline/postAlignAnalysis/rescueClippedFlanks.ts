import fs from "fs/promises";
import path from "path";
import { spawnTool } from "../tools";
import { buildMinimap2RescueArgs } from "../tools/minimap2";
import { logger } from "../../../worker/logger";
import {
  buildClipCandidates,
  classifyClipJunction,
  DEFAULT_CLIP_RESCUE_POLICY,
  shouldPromoteClip,
  type ClipCandidate,
  type ClipHit,
  type ClipRescuePolicy,
} from "./clipRescuePolicy";
import type { AlignmentSegment, ClassifiedRead } from "./types";

type PafRecord = {
  queryName: string;
  queryStart: number;
  queryEnd: number;
  strand: "+" | "-";
  target: string;
  targetStart: number;
  targetEnd: number;
  matches: number;
  blockLength: number;
  mapq: number;
};

export type RescueClippedFlanksParams = {
  readMap: Map<string, AlignmentSegment[]>;
  classifiedReads: ClassifiedRead[];
  referencePath: string;
  workspacePath: string;
  threads: number;
  cassetteLength: number;
  policy?: Partial<ClipRescuePolicy>;
};

export type RescueClippedFlanksResult = {
  rescuedReadIds: string[];
  candidates: number;
  hits: number;
};

const RESCUE_FASTA = "clip_rescue.fasta";

function wrap(sequence: string, width = 80): string {
  const lines: string[] = [];
  for (let i = 0; i < sequence.length; i += width) {
    lines.push(sequence.slice(i, i + width));
  }
  return lines.join("\n");
}

function parsePafLine(line: string): PafRecord | null {
  if (!line || line.startsWith("#")) return null;
  const fields = line.split("\t");
  if (fields.length < 12) return null;

  const [
    queryName,
    ,
    queryStart,
    queryEnd,
    strand,
    target,
    ,
    targetStart,
    targetEnd,
    matches,
    blockLength,
    mapq,
  ] = fields;

  if (
    queryName === undefined ||
    queryStart === undefined ||
    queryEnd === undefined ||
    strand === undefined ||
    target === undefined ||
    targetStart === undefined ||
    targetEnd === undefined ||
    matches === undefined ||
    blockLength === undefined ||
    mapq === undefined
  ) {
    return null;
  }

  return {
    queryName,
    queryStart: Number(queryStart),
    queryEnd: Number(queryEnd),
    strand: strand === "-" ? "-" : "+",
    target,
    targetStart: Number(targetStart),
    targetEnd: Number(targetEnd),
    matches: Number(matches),
    blockLength: Number(blockLength),
    mapq: Number(mapq),
  };
}

function runMinimap2(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawnTool("minimap2", args);
    let stdout = "";
    let stderr = "";

    proc.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code === 0) {
        resolve(stdout);
      } else {
        reject(
          new Error(
            `Clip rescue alignment failed with code ${code}\n${stderr}`,
          ),
        );
      }
    });

    proc.stdin.end();
  });
}

function toHit(record: PafRecord): ClipHit {
  return {
    target: record.target,
    targetStart: record.targetStart,
    targetEnd: record.targetEnd,
    queryStart: record.queryStart,
    queryEnd: record.queryEnd,
    strand: record.strand,
    mapq: record.mapq,
    matches: record.matches,
    blockLength: record.blockLength,
  };
}

/**
 * Realign soft-clipped read tails against the combined reference and promote
 * reads whose tail maps to the opposite side of the genome/T-DNA boundary.
 *
 * This recovers the short genomic flanks that are common in TAIL-PCR
 * products, where the primary alignment only emits the T-DNA or only the
 * genome portion.
 */
export async function rescueClippedFlanks({
  readMap,
  classifiedReads,
  referencePath,
  workspacePath,
  threads,
  cassetteLength,
  policy: policyOverride,
}: RescueClippedFlanksParams): Promise<RescueClippedFlanksResult> {
  const policy: ClipRescuePolicy = {
    ...DEFAULT_CLIP_RESCUE_POLICY,
    ...policyOverride,
  };

  const candidatesByQuery = new Map<
    string,
    { candidate: ClipCandidate; read: ClassifiedRead }
  >();
  const readsById = new Map(
    classifiedReads.map((read) => [read.readId, read]),
  );

  let candidateIndex = 0;
  for (const read of classifiedReads) {
    const segments = readMap.get(read.readId);
    if (!segments || segments.length === 0) continue;

    const candidates = buildClipCandidates(
      read,
      segments,
      policy.minClipLength,
    );

    for (const candidate of candidates) {
      const queryName = `q${candidateIndex++}`;
      candidatesByQuery.set(queryName, { candidate, read });
    }
  }

  if (candidatesByQuery.size === 0) {
    return { rescuedReadIds: [], candidates: 0, hits: 0 };
  }

  const fasta = Array.from(candidatesByQuery.entries())
    .map(([queryName, { candidate }]) => `>${queryName}\n${wrap(candidate.sequence)}`)
    .join("\n");

  const queryPath = path.join(workspacePath, RESCUE_FASTA);
  await fs.writeFile(queryPath, `${fasta}\n`);

  let pafOutput: string;
  try {
    pafOutput = await runMinimap2(
      buildMinimap2RescueArgs({
        referencePath,
        queryFastaPath: queryPath,
        threads,
      }),
    );
  } finally {
    await fs.rm(queryPath, { force: true }).catch(() => {});
  }

  // Keep the best hit per query, then the best hit per read.
  const bestByQuery = new Map<string, PafRecord>();
  for (const line of pafOutput.split(/\r?\n/)) {
    const record = parsePafLine(line);
    if (!record) continue;

    const previous = bestByQuery.get(record.queryName);
    if (
      !previous ||
      record.mapq > previous.mapq ||
      (record.mapq === previous.mapq &&
        record.blockLength > previous.blockLength)
    ) {
      bestByQuery.set(record.queryName, record);
    }
  }

  type Promotion = {
    candidate: ClipCandidate;
    read: ClassifiedRead;
    hit: PafRecord;
    kind: "cassette" | "backbone";
  };

  const bestByRead = new Map<string, Promotion>();
  let hitCount = 0;

  for (const [queryName, record] of bestByQuery) {
    const entry = candidatesByQuery.get(queryName);
    if (!entry) continue;

    const hit = toHit(record);
    if (!shouldPromoteClip(entry.candidate, hit, policy)) {
      continue;
    }

    hitCount++;

    const kind = classifyClipJunction(
      entry.candidate,
      hit,
      cassetteLength,
    );
    if (!kind) continue;

    const previous = bestByRead.get(entry.read.readId);
    if (
      !previous ||
      record.mapq > previous.hit.mapq ||
      (record.mapq === previous.hit.mapq &&
        record.blockLength > previous.hit.blockLength)
    ) {
      bestByRead.set(entry.read.readId, {
        candidate: entry.candidate,
        read: entry.read,
        hit: record,
        kind,
      });
    }
  }

  const rescuedReadIds: string[] = [];

  for (const [readId, promotion] of bestByRead) {
    const segments = readMap.get(readId);
    if (!segments) continue;

    const { candidate, read, hit, kind } = promotion;
    const readLength = candidate.readLength;
    const newSegment: AlignmentSegment = {
      readId,
      readLength,
      readStart: candidate.start,
      readEnd: candidate.end,
      refName: hit.target,
      refLength: 0,
      refStart: hit.targetStart,
      refEnd: hit.targetEnd,
      leftClip: candidate.start,
      rightClip: readLength - candidate.end,
      strand: hit.strand,
      mapQ: hit.mapq,
      alnLen: hit.targetEnd - hit.targetStart,
      sequence: segments[0]?.sequence ?? candidate.sequence,
    };

    segments.push(newSegment);
    read.alignments.push(newSegment);
    read.class =
      kind === "cassette"
        ? "genome_cassette_junction"
        : "genome_backbone_junction";
    read.isStructurallyComplex = true;

    rescuedReadIds.push(readId);
  }

  logger.info(
    {
      candidates: candidatesByQuery.size,
      hits: hitCount,
      rescuedReads: rescuedReadIds.length,
    },
    "Clip rescue complete",
  );

  return {
    rescuedReadIds,
    candidates: candidatesByQuery.size,
    hits: hitCount,
  };
}
