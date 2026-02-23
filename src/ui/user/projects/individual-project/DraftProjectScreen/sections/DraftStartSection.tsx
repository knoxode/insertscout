"use client";

import { useTransition } from "react";
import { startAnalysisAction } from "@/src/server-actions/projects/startAnalysis";

type Props = {
  projectId: string;
  readiness: {
    isReady: boolean;
    hasSamples: boolean;
    hasGenome: boolean;
    hasTdna: boolean;
  };
};

export default function DraftStartSection({
  projectId,
  readiness,
}: Props) {
  const [isPending, startTransition] = useTransition();

  function handleStart() {
    startTransition(() => {
      startAnalysisAction(projectId);
    });
  }

  return (
    <section className="card space-y-6">
      <header>
        <h2 className="card-header">
          Start Analysis
        </h2>
      </header>

      <div className="space-y-2 text-sm">
        {!readiness.isReady && (
          <div className="text-neutral-400">
            Project is not ready.
          </div>
        )}

        {!readiness.hasSamples && (
          <div className="text-red-400">
            • No samples uploaded
          </div>
        )}

        {!readiness.hasGenome && (
          <div className="text-red-400">
            • Genome not selected
          </div>
        )}

        {!readiness.hasTdna && (
          <div className="text-red-400">
            • T-DNA assembly not selected
          </div>
        )}
      </div>

      <div>
        <button
          onClick={handleStart}
          disabled={!readiness.isReady || isPending}
          className="
            px-4 py-2 rounded-md
            bg-indigo-600 hover:bg-indigo-500
            disabled:opacity-50 disabled:cursor-not-allowed
            card-header
            transition-colors
          "
        >
          {isPending ? "Starting..." : "Start Analysis"}
        </button>
      </div>
    </section>
  );
}
