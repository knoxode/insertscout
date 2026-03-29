"use client";

import { useMemo } from "react";
import VisualisationWorkspace from "./VisualisationWorkspace";
import type { CompletedProjectDTO } from "@insertscout/core/project/getCompletedProjectAggregate";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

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
      <Card className="overflow-hidden border-border/80 bg-card/60 backdrop-blur-[2px]">
        <CardHeader className="flex flex-row items-start justify-between gap-6 border-border/60 px-6 py-5">
          {/* Left */}
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              Visualisation
            </p>

            <CardTitle className="text-4xl font-semibold tracking-tight">
              Explore Alignment Results
            </CardTitle>

            <CardDescription className="max-w-2xl text-lg">
              Interactively explore genomic alignments and annotations for your selected project.
            </CardDescription>
          </div>

          {/* Right */}
          <div className="space-y-3 text-right">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              Active Assembly
            </p>

            <p className="text-3xl font-semibold uppercase">
              {activeAssembly ?? "None selected"}
            </p>
          </div>
        </CardHeader>
      </Card>

      <VisualisationWorkspace
        projects={projects}
        selectedSampleId={initialSampleId}
      />
    </div>
  );
}
