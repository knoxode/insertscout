"use client";

import { useMemo } from 'react';
import VisualisationWorkspace from './VisualisationWorkspace';
import type { CompletedProjectDTO } from '@insertscout/core/project/getCompletedProjectAggregate';

type Props = {
  projects: CompletedProjectDTO[];
  initialSampleId: string | null;
};

export default function VisualisationPageClient({
  projects,
  initialSampleId,
}: Props) {

  /* ---------------------------------------
     Build sample → project index
  ---------------------------------------- */

  const sampleIndex = useMemo(() => {
    const map = new Map<
      string,
      { project: CompletedProjectDTO }
    >();

    for (const p of projects) {
      for (const j of p.jobs) {
        map.set(j.sample.id, { project: p });
      }
    }

    return map;
  }, [projects]);

  /* ---------------------------------------
     Derive active assembly from URL
  ---------------------------------------- */

  const activeAssembly = useMemo(() => {
    if (!initialSampleId) return null;

    const match = sampleIndex.get(initialSampleId);
    if (!match) return null;

    const assembly = match.project.project.genomeAssembly;

    return `${assembly.name} ${assembly.version}`;
  }, [initialSampleId, sampleIndex]);

  /* ---------------------------------------
     Render
  ---------------------------------------- */

  return (
    <div className="p-8 space-y-8">
      <section className="page-top-banner flex items-start justify-between">
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-widest text-neutral-500">
              Visualisation
            </p>

            <h1 className="text-4xl font-semibold tracking-tight text-white">
              Explore Alignment Results
            </h1>
          </div>

          <p className="text-neutral-300 max-w-2xl text-lg">
            Interactively explore genomic alignments and annotations for your selected project.
          </p>
        </div>

        <div className="text-right space-y-3">
          <p className="text-xs uppercase tracking-widest text-neutral-500">
            Active Assembly
          </p>

          <p className="text-3xl font-semibold text-white uppercase">
            {activeAssembly ?? "None selected"}
          </p>
        </div>
      </section>

      <VisualisationWorkspace
        projects={projects}
        selectedSampleId={initialSampleId}
      />
    </div>
  );
}
