import { getCurrentUser } from '@/server-actions/auth/getCurrentUser'
import { getUserProjects } from '@/server/queries/projects'
import { getDraftProjectAggregate } from '@/server/queries/getDraftProjectAggregate';
import VisualisationWorkspace from './VisualisationWorkspace'

export default async function Page() {
  const user = await getCurrentUser()
  const projects = await getUserProjects(user.id)
  const aggregates = await Promise.all(
    projects.map((p) => getDraftProjectAggregate(p.id, user.id))
  );

  // Pre-fetch samples for all projects
  return (
    <div className="p-8 space-y-8">

      {/* Banner */}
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

          <p className="text-3xl font-semibold text-white">
            Volvox
          </p>

          <a
            href="/references/genome"
            className="inline-block mt-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
          >
            Manage Genomes
          </a>
        </div>
      </section>

      <VisualisationWorkspace projectsAggregate={aggregates} />
    </div>
  );
}
