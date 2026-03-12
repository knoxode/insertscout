'use client';

import { useState } from 'react';
import VisualisationWorkspace from './VisualisationWorkspace';
import type { CompletedProjectDTO } from 'server/queries/getCompletedProjectAggregate';

type Props = {
  projects: CompletedProjectDTO[];
};

export default function VisualisationPageClient({ projects }: Props) {
  const [activeAssembly, setActiveAssembly] = useState<string | null>(null);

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
        onProjectSelected={(project) => {
          setActiveAssembly(
            project
              ? `${project.project.genomeAssembly.name} ${project.project.genomeAssembly.version}` : null
          );
        }}
      />
    </div>
  );
}
