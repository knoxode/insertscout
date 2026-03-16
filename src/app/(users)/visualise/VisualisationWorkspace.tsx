import { useState, useMemo, useTransition, useEffect } from 'react';
import { CompletedProjectDTO } from 'server/queries/getCompletedProjectAggregate';
import type { Config } from '@/ui/user/projects/visualise/types';
import { buildJBrowseConfig } from '@/server-actions/visualisation/buildJBrowseConfig';
import JBrowseCard from '@/ui/user/projects/visualise/JbrowseCard';

type Props = {
  projects?: CompletedProjectDTO[];
  onProjectSelected?: (project: CompletedProjectDTO | null) => void;
};

export default function VisualisationWorkspace({
  projects = [],
  onProjectSelected,
}: Props) {
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [config, setConfig] = useState<Config | null>(null);
  const [initialLocus, setInitialLocus] = useState<string | null>(null);
  const [loci, setLoci] = useState<any[] | null>(null);
  const [isPending, startTransition] = useTransition();

  /* ---------------------------------------
     Derive selected project
  ---------------------------------------- */

  const selectedProject = useMemo(
    () =>
      projects.find((p) => p.project.id === selectedProjectId) ?? null,
    [projects, selectedProjectId]
  );

  const jobs = selectedProject?.jobs ?? [];

  /* ---------------------------------------
     Emit project selection to parent
  ---------------------------------------- */

  useEffect(() => {
    if (!onProjectSelected) return;

    onProjectSelected(selectedProject);
  }, [selectedProject, onProjectSelected]);

  /* ---------------------------------------
     Handle job selection
  ---------------------------------------- */

  async function handleJobChange(jobId: string) {
    setSelectedJobId(jobId);
    setConfig(null);
    setInitialLocus(null);
    setLoci(null);

    startTransition(async () => {
      const result = await buildJBrowseConfig(jobId);
      if (!result) return;

      setConfig(result.cfg);
      setInitialLocus(result.initialLocus);
      setLoci(result.lociData);
    });
  }

  /* ---------------------------------------
     Render
  ---------------------------------------- */

  return (
    <div className="space-y-6">
      <div className="bg-neutral-900/70 border border-neutral-700 rounded-xl p-5 space-y-4">
        <p className="text-sm text-neutral-400">
          First select a project, then choose a sample. Only completed jobs are
          available for visualisation.
        </p>
        <div className="flex gap-6">
          {/* Project Select */}
          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-widest text-neutral-500">
              Project
            </label>

            <select
              className="bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-white"
              value={selectedProjectId}
              onChange={(e) => {
                const projectId = e.target.value;

                setSelectedProjectId(projectId);
                setSelectedJobId('');
                setConfig(null);
                setInitialLocus(null);
              }}
            >
              <option value="" disabled>
                Select project
              </option>

              {projects.map((p) => (
                <option key={p.project.id} value={p.project.id}>
                  {p.project.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sample Select */}
          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-widest text-neutral-500">
              Sample
            </label>

            <select
              className="bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-white"
              value={selectedJobId}
              disabled={!selectedProject || jobs.length === 0}
              onChange={(e) => handleJobChange(e.target.value)}
            >
              <option value="" disabled>
                Select sample
              </option>

              {jobs.map((job) => (
                <option key={job.jobId} value={job.jobId}>
                  {job.sample.originalFilename ?? job.jobId}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {isPending && (
        <div className="text-sm text-neutral-400">
          Loading viewer...
        </div>
      )}

      {config && initialLocus && loci ? (
        <JBrowseCard
          config={config}
          allLoci={loci}
          initialLoc={initialLocus}
          height={1000}
          variant="dark"
        />
      ) : (
        <div className="text-sm text-neutral-500">
          Select a sample to display the genome viewer.
        </div>
      )}
    </div>
  );
}
