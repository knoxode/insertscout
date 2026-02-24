'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import type { DraftProjectDTO } from '@/server/queries/getDraftProjectAggregate';
import type { Config } from '@/ui/user/projects/visualise/types';
import { buildJBrowseConfig } from '@/server-actions/visualisation/buildJBrowseConfig';
import JBrowseCard from '@/ui/user/projects/visualise/JbrowseCard';

type Props = {
  // array of server-provided project aggregates
  projectsAggregate: DraftProjectDTO[];
};

export default function VisualisationWorkspace({ projectsAggregate }: Props) {
  // state: selected project & sample ids
  const [selectedProjectId, setSelectedProjectId] = useState<string | ''>('');
  const [selectedSampleId, setSelectedSampleId] = useState<string | ''>('');
  const [config, setConfig] = useState<Config | null>(null);

  // transitional UI state
  const [isPending, startTransition] = useTransition();

  // derive a typed projects list (convenience)
  const projects = useMemo(() => projectsAggregate.map((a) => a.project), [projectsAggregate]);

  // find the selected project's DTO (with samples, refs, readiness)
  const selectedProjectAggregate = useMemo(
    () => projectsAggregate.find((p) => p.project.id === selectedProjectId) ?? null,
    [projectsAggregate, selectedProjectId]
  );

  // auto-select first project if there's exactly one and none selected
  useEffect(() => {
    if (!selectedProjectId && projects.length === 1) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  // helper to access samples for currently selected project (typed)
  const samples = selectedProjectAggregate ? selectedProjectAggregate.samples : [];

  // sample selection -> call server action to build the JBrowse config
  async function handleSampleChange(sampleId: string) {
    console.log('clicked sample', sampleId)
    setSelectedSampleId(sampleId);
    setConfig(null);

    try {
      const cfg = await buildJBrowseConfig(sampleId);
      console.log('cfg returned:', cfg);

      startTransition(() => {
        setConfig(cfg);
      });
    } catch (err) {
      console.error('Failed to build JBrowse config', err);
      setConfig(null);
    }
  }
  return (
    <div className="space-y-6">
      {/* Selection Panel (tailwind dark card like your system) */}
      <div className="bg-neutral-900/70 border border-neutral-700 rounded-xl p-5 space-y-4">
        <div className="flex gap-6">
          {/* Project Select */}
          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-widest text-neutral-500">Project</label>

            <select
              className="bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              value={selectedProjectId}
              onChange={(e) => {
                const newProjectId = e.target.value;
                setSelectedProjectId(newProjectId);
                // reset sample + config when switching project
                setSelectedSampleId('');
                setConfig(null);
              }}
            >
              <option value="" disabled>
                Select project
              </option>

              {projectsAggregate.map((agg) => (
                <option key={agg.project.id} value={agg.project.id}>
                  {agg.project.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sample Select */}
          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-widest text-neutral-500">Sample</label>

            <select
              className="bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              value={selectedSampleId}
              disabled={!selectedProjectAggregate || samples.length === 0}
              onChange={(e) => handleSampleChange(e.target.value)}
            >
              <option value="" disabled>
                {selectedProjectAggregate ? 'Select sample' : 'Select project first'}
              </option>

              {samples.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.originalFilename}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Loading state */}
      {isPending && <div className="text-sm text-neutral-400">Loading visualisation...</div>}

      {/* Viewer */}
      {config ? (
        <JBrowseCard config={config} height={650} variant="dark" />
      ) : (
        <div className="text-sm text-neutral-500">Select a sample to display the genome viewer.</div>
      )}
    </div>
  );
}
