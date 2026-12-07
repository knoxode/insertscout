"use client";

import {
  resolveInsertionConfidence,
  type InsertionLocus,
} from "@insertscout/core/analysis/insertion";
import {
  INFERENCE_SUMMARY,
  summariseDetection,
  type DetectionDiagnostics,
  type DetectionVerdict,
} from "@insertscout/core/analysis/detectionSummary";

const VERDICT_STYLES: Record<DetectionVerdict, string> = {
  detected: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  "candidates-only": "border-amber-500/40 bg-amber-500/10 text-amber-300",
  "backbone-only": "border-amber-500/40 bg-amber-500/10 text-amber-300",
  "no-junction": "border-neutral-600/60 bg-neutral-800/40 text-neutral-300",
  "no-reads": "border-red-500/40 bg-red-500/10 text-red-300",
};

export function DetectionRationale({
  insertions,
  detection,
}: {
  insertions: InsertionLocus[];
  detection?: DetectionDiagnostics | null | undefined;
}) {
  const summary = summariseDetection(insertions, detection);
  const inferenceSentences = INFERENCE_SUMMARY.split(". ").map(
    (sentence, index, all) =>
      index < all.length - 1 ? `${sentence}.` : sentence,
  );

  const hasHigh = summary.highConfidenceCassetteCount > 0;
  const hasLow = summary.lowConfidenceCassetteCount > 0;
  const confidence = hasHigh
    ? hasLow
      ? `${summary.highConfidenceCassetteCount} high · ${summary.lowConfidenceCassetteCount} low`
      : "High confidence"
    : null;
  const confidenceClass = hasHigh
    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
    : "border-amber-500/40 bg-amber-500/10 text-amber-300";

  return (
    <div className="max-w-xl space-y-2 whitespace-normal break-words">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${VERDICT_STYLES[summary.verdict]}`}
        >
          {summary.headline}
        </span>
        {confidence ? (
          <span
            className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${confidenceClass}`}
          >
            {confidence}
          </span>
        ) : null}
      </div>

      <details className="group">
        <summary className="cursor-pointer text-xs text-blue-300 hover:underline">
          Why this call?
        </summary>

        <div className="mt-2 space-y-3 rounded-md border border-border/60 bg-black/20 p-3 text-xs leading-relaxed">
          <ul className="list-disc space-y-1.5 pl-4 text-neutral-300">
            {summary.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>

          {insertions.length > 0 ? (
            <div className="space-y-1 border-t border-border/40 pt-2">
              <p className="font-medium text-neutral-200">Locus evidence</p>
              <ul className="space-y-1 text-neutral-300">
                {insertions.map((locus) => (
                  <li
                    key={`${locus.chr}-${locus.position}-${locus.kind ?? "cassette"}`}
                  >
                    <span className="font-mono">
                      {locus.chr}:{locus.position}
                    </span>{" "}
                    — {locus.support} read{locus.support === 1 ? "" : "s"},{" "}
                    {locus.kind === "backbone" ? "backbone" : "cassette"},{" "}
                    {resolveInsertionConfidence(locus) === "low"
                      ? "low-confidence"
                      : "high-confidence"}
                    {locus.rescued ? ", recovered from a soft clip" : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="space-y-1.5 border-t border-border/40 pt-2 text-neutral-400">
            <p className="font-medium text-neutral-200">How calls are made</p>
            {inferenceSentences.map((sentence) => (
              <p key={sentence}>{sentence}</p>
            ))}
          </div>
        </div>
      </details>
    </div>
  );
}
