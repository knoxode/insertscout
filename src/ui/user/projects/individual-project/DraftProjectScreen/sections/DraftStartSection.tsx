"use client";

import { useTransition } from "react";
import { startAnalysisAction } from "@/server-actions/projects/startAnalysis";
import type { ProjectReadinessResult } from "server/projects/readiness";

type Props = {
  projectId: string;
  readiness: ProjectReadinessResult;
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
      <h2 className="card-header"> Start Analysis </h2>
      <p className="text-base">Press the button below to add your samples to our processing queue.</p>

      {/* Blocking Errors */}
      {readiness.blockingReasons.length > 0 && (
        <div className="border w-fit border-red-600/30 bg-red-950/40 rounded-lg p-4">
          <p className="text-sm font-medium text-red-400 mb-2">
            Project cannot run
          </p>

          <ul className="list-disc pl-5 space-y-1 text-sm text-red-300">
            {readiness.blockingReasons.map((reason, i) => (
              <li key={i}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Warnings */}
      {readiness.warnings.length > 0 && (
        <div className="border w-fit border-amber-600/30 bg-amber-950/40 rounded-lg p-4">
          <p className="text-sm font-medium text-amber-400 mb-2">
            Warnings
          </p>

          <ul className="list-disc pl-5 space-y-1 text-sm text-amber-300">
            {readiness.warnings.map((warning, i) => (
              <li key={i}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Ready State */}
      {readiness.isReady && (
        <div className="border w-fit border-green-600/30 bg-green-950/40 rounded-lg p-4">
          <p className="text-sm text-green-400">
            Project is ready for analysis.
          </p>
        </div>
      )}

      <div>
        <button
          onClick={handleStart}
          disabled={!readiness.isReady || isPending}
          aria-disabled={!readiness.isReady || isPending}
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
