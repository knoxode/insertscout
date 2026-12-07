"use client";

import { useMemo } from "react";
import VisualisationWorkspace from "./VisualisationWorkspace";
import type { CompletedProjectDTO } from "@insertscout/core/project/getCompletedProjectAggregate";

import {
  PageHeaderCard,
} from "@/components/ui/page-header";

type Props = {
  projects: CompletedProjectDTO[];
  initialSampleId: string | null;
};

export default function VisualisationPageClient({
  projects,
  initialSampleId,
}: Props) {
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

  const activeAssembly = useMemo(() => {
    if (!initialSampleId) return null;

    const match = sampleIndex.get(initialSampleId);
    if (!match) return null;

    const assembly = match.project.project.genomeAssembly;

    return `${assembly.name} ${assembly.version}`;
  }, [initialSampleId, sampleIndex]);

  return (
    <div className="p-8 space-y-8 font-sans">
      <PageHeaderCard
        eyebrow="Visualisation"
        title="Explore Alignment Results"
        description="Interactively explore genomic alignments and annotations for your selected project."
        metaLabel="Active Assembly"
        metaValue={activeAssembly ?? "None selected"}
        metaClassName="uppercase"
      />

      <VisualisationWorkspace
        projects={projects}
        selectedSampleId={initialSampleId}
      />
    </div>
  );
}
